import random
import string

def generate_quiz_code():
    """Generate a unique 6-character quiz code"""
    return ''.join(random.choices(string.ascii_uppercase + string.digits, k=6))

def calculate_score(participant_id):
    """Calculate total score for a participant"""
    from models import Answer
    return Answer.query.filter_by(participant_id=participant_id, is_correct=True).count()

def get_leaderboard(quiz_id):
    """Get sorted leaderboard for a quiz"""
    from models import Participant
    participants = Participant.query.filter_by(quiz_id=quiz_id).all()
    return sorted(participants, key=lambda p: p.score, reverse=True)