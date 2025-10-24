from flask import Blueprint, request, jsonify
from flask_socketio import emit
from models import Quiz, Question, Participant, Answer
import json
from extensions import db, socketio

quiz_bp = Blueprint('quiz', __name__)

@quiz_bp.route('/create', methods=['POST', 'OPTIONS'])
def create_quiz():
    if request.method == 'OPTIONS':
        return '', 200
        
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400
            
        required_fields = ['title', 'host_name', 'questions']
        for field in required_fields:
            if field not in data:
                return jsonify({'success': False, 'error': f'Missing field: {field}'}), 400
        
        quiz = Quiz(
            title=data['title'],
            description=data.get('description', ''),
            host_name=data['host_name']
        )
        
        db.session.add(quiz)
        db.session.flush()
        
        for i, q_data in enumerate(data['questions']):
            question = Question(
                quiz_id=quiz.id,
                question_text=q_data['question_text'],
                option_a=q_data['option_a'],
                option_b=q_data['option_b'],
                option_c=q_data.get('option_c', ''),
                option_d=q_data.get('option_d', ''),
                correct_answer=q_data['correct_answer'],
                time_limit=q_data.get('time_limit', 30),
                question_order=i + 1
            )
            db.session.add(question)
        
        db.session.commit()
        return jsonify({'success': True, 'quiz': quiz.to_dict()}), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400

@quiz_bp.route('/<string:code>', methods=['GET', 'OPTIONS'])
def get_quiz_by_code(code):
    if request.method == 'OPTIONS':
        return '', 200
        
    try:
        quiz = Quiz.query.filter_by(code=code).first()
        if not quiz:
            return jsonify({'success': False, 'message': 'Quiz not found'}), 404
        
        return jsonify({
            'success': True,
            'quiz': quiz.to_dict()
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 400

@quiz_bp.route('/<string:code>/join', methods=['POST', 'OPTIONS'])
def join_quiz_by_code(code):
    if request.method == 'OPTIONS':
        return '', 200
        
    try:
        data = request.get_json()
        name = data.get('name')
        
        if not name:
            return jsonify({'success': False, 'message': 'Name is required'}), 400
        
        quiz = Quiz.query.filter_by(code=code).first()
        if not quiz:
            return jsonify({'success': False, 'message': 'Quiz not found'}), 404
        
        if quiz.is_completed:
            return jsonify({'success': False, 'message': 'Quiz has already ended'}), 400
        
        existing = Participant.query.filter_by(quiz_id=quiz.id, name=name).first()
        if existing:
            return jsonify({'success': False, 'message': 'Name already taken'}), 400
        
        participant = Participant(
            quiz_id=quiz.id,
            name=name
        )
        
        db.session.add(participant)
        db.session.commit()
        
        # Emit participant joined event
        socketio.emit('participant_update', {
            'action': 'joined',
            'participant': participant.to_dict()
        }, room=code)
        
        return jsonify({
            'success': True,
            'message': 'Successfully joined quiz',
            'participantId': str(participant.id),
            'quiz': quiz.to_dict()
        }), 200
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 400

@quiz_bp.route('/<string:code>/current-question', methods=['GET', 'OPTIONS'])
def get_current_question(code):
    """Get the current active question for a quiz"""
    if request.method == 'OPTIONS':
        return '', 200
        
    try:
        quiz = Quiz.query.filter_by(code=code).first()
        if not quiz:
            return jsonify({'success': False, 'message': 'Quiz not found'}), 404
        
        if not quiz.is_active:
            return jsonify({'success': False, 'message': 'Quiz has not started yet'}), 400
        
        if quiz.is_completed:
            return jsonify({'success': False, 'message': 'Quiz has been completed'}), 400
        
        # Get total number of questions
        total_questions = Question.query.filter_by(quiz_id=quiz.id).count()
        
        # Get current question (1-indexed in frontend, 0-indexed in backend)
        current_question = Question.query.filter_by(
            quiz_id=quiz.id,
            question_order=quiz.current_question_index + 1
        ).first()
        
        if not current_question:
            return jsonify({'success': False, 'message': 'No question found'}), 404
        
        # Prepare options array
        options = [current_question.option_a, current_question.option_b]
        if current_question.option_c:
            options.append(current_question.option_c)
        if current_question.option_d:
            options.append(current_question.option_d)
        
        return jsonify({
            'success': True,
            'number': quiz.current_question_index + 1,
            'total': total_questions,
            'text': current_question.question_text,
            'options': options,
            'timeLimit': current_question.time_limit,
            'questionId': current_question.id
        }), 200
        
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 400

@quiz_bp.route('/<string:code>/submit-answer', methods=['POST', 'OPTIONS'])
def submit_answer_by_code(code):
    """Submit an answer for the current question"""
    if request.method == 'OPTIONS':
        return '', 200
        
    try:
        data = request.get_json()
        participant_id = data.get('participantId')
        answer_index = data.get('answer')
        
        if participant_id is None or answer_index is None:
            return jsonify({'success': False, 'message': 'Missing required fields'}), 400
        
        quiz = Quiz.query.filter_by(code=code).first()
        if not quiz:
            return jsonify({'success': False, 'message': 'Quiz not found'}), 404
        
        participant = Participant.query.get(participant_id)
        if not participant:
            return jsonify({'success': False, 'message': 'Participant not found'}), 404
        
        # Get current question
        current_question = Question.query.filter_by(
            quiz_id=quiz.id,
            question_order=quiz.current_question_index + 1
        ).first()
        
        if not current_question:
            return jsonify({'success': False, 'message': 'No active question'}), 400
        
        # Check if already answered
        existing_answer = Answer.query.filter_by(
            participant_id=participant_id,
            question_id=current_question.id
        ).first()
        
        if existing_answer:
            return jsonify({'success': False, 'message': 'Already answered this question'}), 400
        
        # Map answer index to letter (0->A, 1->B, 2->C, 3->D)
        answer_letter = chr(65 + answer_index)
        is_correct = answer_letter == current_question.correct_answer.upper()
        
        # Create answer record
        answer = Answer(
            participant_id=participant_id,
            question_id=current_question.id,
            selected_answer=answer_letter,
            is_correct=is_correct
        )
        
        db.session.add(answer)
        
        # Update participant score if correct
        if is_correct:
            participant.score += 10  # 10 points per correct answer
        
        db.session.commit()
        
        return jsonify({
            'success': True,
            'isCorrect': is_correct,
            'score': participant.score,
            'correctAnswer': current_question.correct_answer
        }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 400

@quiz_bp.route('/<string:code>/participants', methods=['GET', 'OPTIONS'])
def get_participants_by_code(code):
    if request.method == 'OPTIONS':
        return '', 200
        
    try:
        quiz = Quiz.query.filter_by(code=code).first()
        if not quiz:
            return jsonify({'success': False, 'message': 'Quiz not found'}), 404
        
        participants = Participant.query.filter_by(quiz_id=quiz.id).all()
        return jsonify({
            'success': True,
            'participants': [p.to_dict() for p in participants]
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 400

@quiz_bp.route('/<string:code>/start', methods=['POST', 'OPTIONS'])
def start_quiz(code):
    """Start the quiz and notify all participants via WebSocket"""
    if request.method == 'OPTIONS':
        return '', 200
        
    try:
        quiz = Quiz.query.filter_by(code=code).first()
        if not quiz:
            return jsonify({'success': False, 'message': 'Quiz not found'}), 404
        
        if quiz.is_active:
            return jsonify({'success': False, 'message': 'Quiz already started'}), 400
        
        # Mark quiz as active and set to first question
        quiz.is_active = True
        quiz.current_question_index = 0
        db.session.commit()
        
        print(f'✅ Quiz {code} started')
        
        # CRITICAL: Emit WebSocket event to all participants in the room
        socketio.emit('quiz_started', {
            'quiz_code': code,
            'message': 'Quiz has started!'
        }, room=code)
        
        print(f'✅ Emitted quiz_started event to room: {code}')
        
        return jsonify({
            'success': True,
            'message': 'Quiz started successfully'
        }), 200
        
    except Exception as e:
        db.session.rollback()
        print(f'❌ Error starting quiz: {str(e)}')
        return jsonify({'success': False, 'message': str(e)}), 400

@quiz_bp.route('/<string:code>/next-question', methods=['POST', 'OPTIONS'])
def next_question_by_code(code):
    if request.method == 'OPTIONS':
        return '', 200
        
    try:
        quiz = Quiz.query.filter_by(code=code).first()
        if not quiz:
            return jsonify({'success': False, 'message': 'Quiz not found'}), 404
        
        total_questions = Question.query.filter_by(quiz_id=quiz.id).count()
        
        # Move to next question
        quiz.current_question_index += 1
        
        if quiz.current_question_index >= total_questions:
            # Quiz completed
            quiz.is_completed = True
            quiz.is_active = False
            db.session.commit()
            
            # Emit quiz completed event
            socketio.emit('quiz_completed', {
                'success': True,
                'message': 'Quiz completed!',
                'quiz_code': code
            }, room=code)
            
            return jsonify({
                'success': True,
                'data': {
                    'quiz_completed': True
                }
            }), 200
        else:
            db.session.commit()
            
            # Emit next question event
            socketio.emit('next_question', {
                'success': True,
                'quiz_code': code,
                'question_index': quiz.current_question_index
            }, room=code)
            
            return jsonify({
                'success': True,
                'data': {
                    'quiz_completed': False,
                    'current_question': quiz.current_question_index + 1
                }
            }), 200
        
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'message': str(e)}), 400

@quiz_bp.route('/<string:code>/results', methods=['GET', 'OPTIONS'])
def get_results_by_code(code):
    if request.method == 'OPTIONS':
        return '', 200
        
    try:
        quiz = Quiz.query.filter_by(code=code).first()
        if not quiz:
            return jsonify({'success': False, 'message': 'Quiz not found'}), 404
        
        participants = Participant.query.filter_by(quiz_id=quiz.id).all()
        
        results = []
        for participant in participants:
            participant_data = participant.to_dict()
            participant_data['answers'] = [a.to_dict() for a in participant.answers]
            results.append(participant_data)
        
        return jsonify({
            'success': True,
            'quiz': quiz.to_dict(),
            'results': sorted(results, key=lambda x: x['score'], reverse=True)
        }), 200
    except Exception as e:
        return jsonify({'success': False, 'message': str(e)}), 400

@quiz_bp.route('/', methods=['GET'])
def get_quizzes():
    return jsonify({"message": "Quiz routes working"})