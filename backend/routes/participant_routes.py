from flask import Blueprint, request, jsonify
from flask_socketio import emit, join_room
from extensions import db
from models import Quiz, Participant, Question, Answer

participant_bp = Blueprint('participant', __name__)

@participant_bp.route('/', methods=['GET'])
def get_participants():
    return jsonify({"message": "Participant routes working"})

@participant_bp.route('/join', methods=['POST', 'OPTIONS'])
def join_quiz():
    if request.method == 'OPTIONS':
        return '', 200
        
    try:
        data = request.get_json()
        quiz_code = data['quiz_code']
        participant_name = data['name']
        
        quiz = Quiz.query.filter_by(code=quiz_code).first()
        if not quiz:
            return jsonify({'success': False, 'error': 'Quiz not found'}), 404
        
        if quiz.is_completed:
            return jsonify({'success': False, 'error': 'Quiz has already ended'}), 400
        
        existing = Participant.query.filter_by(quiz_id=quiz.id, name=participant_name).first()
        if existing:
            return jsonify({'success': False, 'error': 'Name already taken'}), 400
        
        participant = Participant(
            quiz_id=quiz.id,
            name=participant_name
        )
        
        db.session.add(participant)
        db.session.commit()
        
        return jsonify({
            'success': True,
            'participant': participant.to_dict(),
            'quiz': quiz.to_dict()
        }), 201
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400

@participant_bp.route('/<int:participant_id>/answer', methods=['POST', 'OPTIONS'])
def submit_answer(participant_id):
    if request.method == 'OPTIONS':
        return '', 200
        
    try:
        data = request.get_json()
        participant = Participant.query.get_or_404(participant_id)
        quiz = participant.quiz
        
        current_question = Question.query.filter_by(
            quiz_id=quiz.id, 
            order=quiz.current_question
        ).first()
        
        if not current_question:
            return jsonify({'success': False, 'error': 'No active question'}), 400
        
        existing_answer = Answer.query.filter_by(
            participant_id=participant_id,
            question_id=current_question.id
        ).first()
        
        if existing_answer:
            return jsonify({'success': False, 'error': 'Already answered'}), 400
        
        is_correct = data['answer'].upper() == current_question.correct_answer
        
        answer = Answer(
            participant_id=participant_id,
            question_id=current_question.id,
            answer=data['answer'].upper(),
            time_taken=data.get('time_taken', 0),
            is_correct=is_correct
        )
        
        db.session.add(answer)
        
        if is_correct:
            participant.score += 1
        
        db.session.commit()
        
        return jsonify({'success': True, 'is_correct': is_correct})
    
    except Exception as e:
        db.session.rollback()
        return jsonify({'success': False, 'error': str(e)}), 400