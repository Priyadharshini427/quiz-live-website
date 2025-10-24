from flask_socketio import emit, join_room, leave_room
from extensions import socketio, db
from models import Quiz, Participant, Question
import eventlet

# Use eventlet for background timer tasks
eventlet.monkey_patch()

@socketio.on('connect')
def handle_connect():
    print('Client connected')
    emit('connected', {'data': 'Connected to server'})

@socketio.on('disconnect')
def handle_disconnect():
    print('Client disconnected')

@socketio.on('join_quiz')
def handle_join_room(data):
    """Join a quiz room for real-time updates"""
    try:
        quiz_code = data.get('quiz_code')
        participant_id = data.get('participant_id')

        if not quiz_code:
            emit('error', {'message': 'Quiz code required'})
            return

        # Join the room named after the quiz code
        join_room(quiz_code)

        print(f"Client joined room: {quiz_code}, participant: {participant_id}")

        # Notify others in the room
        emit('joined_quiz', {
            'participant_id': participant_id,
            'quiz_code': quiz_code
        }, room=quiz_code, include_self=False)

        emit('room_joined', {
            'success': True,
            'quiz_code': quiz_code,
            'participant_id': participant_id
        })

    except Exception as e:
        print(f"Error joining room: {str(e)}")
        emit('error', {'message': str(e)})

@socketio.on('leave_quiz')
def handle_leave_room(data):
    """Leave a quiz room"""
    try:
        quiz_code = data.get('quiz_code')
        if quiz_code:
            leave_room(quiz_code)
            print(f"Client left room: {quiz_code}")
    except Exception as e:
        print(f"Error leaving room: {str(e)}")

def question_timer(quiz_code, duration):
    """Background timer that counts down and moves quiz forward automatically."""
    time_left = duration
    while time_left > 0:
        socketio.emit('timer_update', {
            'timeLeft': time_left,
            'quiz_code': quiz_code
        }, room=quiz_code)
        eventlet.sleep(1)
        time_left -= 1

    print(f"Timer finished for quiz {quiz_code}, moving to next question automatically")
    # Automatically advance to next question when timer ends
    with socketio.server.environ.get('flask._request_ctx_stack').app.app_context():
        try:
            quiz = Quiz.query.filter_by(code=quiz_code).first()
            if not quiz or quiz.is_completed:
                print(f"Quiz not found or already completed: {quiz_code}")
                return

            quiz.current_question_index += 1

            total_questions = Question.query.filter_by(quiz_id=quiz.id).count()

            if quiz.current_question_index >= total_questions:
                quiz.is_completed = True
                quiz.is_active = False
                db.session.commit()

                socketio.emit('quiz_completed', {
                    'success': True,
                    'message': 'Quiz completed!',
                    'quiz_code': quiz_code
                }, room=quiz_code)
                print(f"Quiz {quiz_code} completed and event emitted.")
            else:
                db.session.commit()
                socketio.emit('next_question', {
                    'success': True,
                    'quiz_code': quiz_code,
                    'question_index': quiz.current_question_index
                }, room=quiz_code)
                print(f"Next question event emitted for quiz {quiz_code}.")

                # Restart timer for next question
                # Fetch the new question's time limit
                next_question = Question.query.filter_by(
                    quiz_id=quiz.id,
                    question_order=quiz.current_question_index + 1
                ).first()

                if next_question:
                    socketio.start_background_task(question_timer, quiz_code, next_question.time_limit or 30)
                else:
                    print("No next question found to start timer.")
        except Exception as e:
            print(f"Error in automatic next question timer: {e}")
            db.session.rollback()

@socketio.on('start_quiz')
def handle_start_quiz(data):
    """Handle quiz start event from host and start first question timer"""
    try:
        quiz_code = data.get('quiz_code')

        quiz = Quiz.query.filter_by(code=quiz_code).first()
        if not quiz:
            emit('error', {'message': 'Quiz not found'})
            return

        # Update quiz status
        quiz.is_active = True
        quiz.is_completed = False
        quiz.current_question_index = 0
        db.session.commit()

        first_question = Question.query.filter_by(
            quiz_id=quiz.id,
            question_order=1
        ).first()

        if not first_question:
            emit('error', {'message': 'No questions found'})
            return

        # Emit to all participants in the room
        emit('quiz_started', {
            'success': True,
            'message': 'Quiz has started!',
            'quiz_code': quiz_code
        }, room=quiz_code)

        print(f"Quiz {quiz_code} started and broadcasted to room")

        # Start timer for the first question asynchronously
        socketio.start_background_task(question_timer, quiz_code, first_question.time_limit or 30)

    except Exception as e:
        print(f"Error starting quiz: {str(e)}")
        db.session.rollback()
        emit('error', {'message': str(e)})

@socketio.on('next_question')
def handle_next_question(data):
    """Move to next question manually (e.g. host triggered)"""
    try:
        quiz_code = data.get('quiz_code')

        quiz = Quiz.query.filter_by(code=quiz_code).first()
        if not quiz:
            emit('error', {'message': 'Quiz not found'})
            return

        quiz.current_question_index += 1

        total_questions = Question.query.filter_by(quiz_id=quiz.id).count()

        if quiz.current_question_index >= total_questions:
            quiz.is_completed = True
            quiz.is_active = False
            db.session.commit()

            emit('quiz_completed', {
                'success': True,
                'message': 'Quiz completed!',
                'quiz_code': quiz_code
            }, room=quiz_code)
        else:
            db.session.commit()

            emit('next_question', {
                'success': True,
                'quiz_code': quiz_code,
                'question_index': quiz.current_question_index
            }, room=quiz_code)

            # Start timer for next question
            next_question = Question.query.filter_by(
                quiz_id=quiz.id,
                question_order=quiz.current_question_index + 1
            ).first()

            if next_question:
                socketio.start_background_task(question_timer, quiz_code, next_question.time_limit or 30)

    except Exception as e:
        print(f"Error moving to next question: {str(e)}")
        db.session.rollback()
        emit('error', {'message': str(e)})

@socketio.on('timer_tick')
def handle_timer_tick(data):
    """Broadcast timer updates to all participants"""
    try:
        quiz_code = data.get('quiz_code')
        time_left = data.get('time_left')

        emit('timer_update', {
            'timeLeft': time_left,
            'quiz_code': quiz_code
        }, room=quiz_code, include_self=False)

    except Exception as e:
        print(f"Error broadcasting timer: {str(e)}")
