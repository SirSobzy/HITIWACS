from .academic_classifier import AcademicClassifier
from .malicious import EnhancedMaliciousDetector

# Simple container for scanners if needed by legacy code, 
# though direct use is preferred now.
class SecurityScanner:
    def __init__(self):
        self.malicious_detector = EnhancedMaliciousDetector()
        self.academic_classifier = AcademicClassifier()