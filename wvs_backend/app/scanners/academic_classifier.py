import re
import os
import math
import joblib
import pandas as pd
from urllib.parse import urlparse

class AcademicClassifier:
    """
    STRICT WHITE-LIST POLICY: Only allow approved academic domains.
    Everything else is classified as 'Non-Academic' and blocked.
    """
    def __init__(self):
        # Approved Top-Level Domains and Patterns
        self.approved_tlds = [
            r'.*\.edu$', r'.*\.ac\..*$', r'.*\.org$', r'.*\.gov$', 
            r'.*\.int$', r'.*\.edu\..*$', r'.*\.mil$', r'.*\.co\.zw$',
            r'.*\.org\.zw$', r'.*\.ac\.zw$'
        ]
        
        # Specific Approved Domains (Exact or Subdomain Match)
        self.approved_domains = [
            # AI & LEARNING PLATFORMS
            'openai.com', 'chat.openai.com', 'chatgpt.com', 'claude.ai', 'anthropic.com',
            'gemini.google.com', 'bard.google.com', 'perplexity.ai', 'poe.com', 
            'huggingface.co', 'deepmind.google', 'mistral.ai', 'replicate.com',
            
            # EDUCATIONAL PLATFORMS
            'khanacademy.org', 'coursera.org', 'edx.org', 'udemy.com', 'futurelearn.com',
            'alison.com', 'nesoacademy.org', 'pluralsight.com', 'brilliant.org',
            'sololearn.com', 'skillshare.com', 'memrise.com', 'duolingo.com',
            'masterclass.com', 'ted.com', 'openculture.com', 'codecademy.com',
            'datacamp.com', 'linkedin.com/learning', 'greatlearning.in',
            
            # PROGRAMMING & TECH
            'stackoverflow.com', 'github.com', 'gitlab.com', 'freecodecamp.org',
            'w3schools.com', 'geeksforgeeks.org', 'developer.mozilla.org',
            'replit.com', 'codesandbox.io', 'leetcode.com', 'hackerrank.com',
            'codewars.com', 'kaggle.com', 'bitbucket.org', 'sourceforce.net',
            'jetbrains.com', 'intellij.com', 'pycharm.com', 'visualstudio.com',
            'code.visualstudio.com', 'android.com', 'developer.android.com',
            'gradle.org', 'maven.apache.org', 'npm.js', 'npmjs.com', 'yarnpkg.com',
            'pypi.org', 'anaconda.com', 'jupyter.org', 'colab.research.google.com',
            
            # RESEARCH & ACADEMIC SOURCES
            'scholar.google.com', 'researchgate.net', 'jstor.org', 'ieee.org',
            'ieeexplore.ieee.org', 'springer.com', 'sciencedirect.com', 'arxiv.org',
            'nature.com', 'science.org', 'pubmed.ncbi.nlm.nih.gov', 'academia.edu',
            'elsevier.com', 'wiley.com', 'tandfonline.com', 'frontiersin.org',
            'sagepub.com', 'oxfordabstracts.com', 'mdpi.com', 'plos.org',
            'scielo.org', 'biomedcentral.com', 'thelancet.com', 'cell.com',
            
            # BOOKS & LIBRARIES
            'books.google.com', 'openlibrary.org', 'gutenberg.org', 'archive.org',
            'wikipedia.org', 'britannica.com', 'worldcat.org', 'loc.gov',
            'z-lib.org', 'libgen.is', 'pdfdrive.com', 'scribd.com',
            
            # DOCUMENTATION & TECH REFERENCES
            'docs.python.org', 'react.dev', 'nodejs.org', 'numpy.org', 
            'pandas.pydata.org', 'typescriptlang.org', 'tailwindcss.com',
            'nextjs.org', 'vuejs.org', 'rust-lang.org', 'go.dev',
            'aws.amazon.com', 'azure.microsoft.com', 'cloud.google.com',
            'docker.com', 'kubernetes.io', 'terraform.io', 'nginx.com',
            'postgresql.org', 'mongodb.com', 'redis.io', 'mysql.com',
            'sqlite.org', 'apache.org', 'linux.org', 'ubuntu.com',
            
            # UNIVERSITIES (GLOBAL & REGIONAL)
            'mit.edu', 'harvard.edu', 'ox.ac.uk', 'cam.ac.uk', 'stanford.edu',
            'ucl.ac.uk', 'imperial.ac.uk', 'berkeley.edu', 'utoronto.ca',
            'ethz.ch', 'nus.edu.sg', 'hku.hk', 'upenn.edu', 'cornell.edu',
            'yale.edu', 'columbia.edu', 'princeton.edu', 'caltech.edu',
            'hit.ac.zw', 'uz.ac.zw', 'msu.ac.zw', 'cut.ac.zw', 'nust.ac.zw',
            'buse.ac.zw', 'gzu.ac.zw', 'lsu.ac.zw', 'staffs.ac.uk',
            'unisa.ac.za', 'uct.ac.za', 'wits.ac.za', 'up.ac.za',
            
            # NOTE & STUDY TOOLS
            'notion.so', 'overleaf.com', 'quizlet.com', 'ankiweb.net',
            'wolframalpha.com', 'symbolab.com', 'canva.com', 'mendeley.com',
            'zotero.org', 'evernote.com', 'slack.com', 'trello.com', 'zoom.us',
            
            # ESSENTIAL TOOLS & CDNs
            'google.com', 'duckduckgo.com', 'microsoft.com', 'apple.com',
            'zoom.us', 'webex.com', 'teams.microsoft.com', 'dropbox.com',
            'kastatic.org', 'kasandbox.org', 'googleapis.com', 'gstatic.com',
            'cloudflare.com', 'fastly.net', 'cdnjs.cloudflare.com', 'netdna-ssl.com',
            'akamaihd.net', 'akamai.net', 'awsstatic.com', 'cloudfront.net',
            
            # ZIMBABWEAN CORPORATE & SERVICES (RESEARCH & UTILITY)
            'okzimbabwe.com', 'okzimbabwe.co.zw', 'tm-picknpay.co.zw', 'spar.co.zw',
            'edgars.co.zw', 'jet.co.zw', 'econet.co.zw', 'netone.co.zw', 'telecel.co.zw',
            'zol.co.zw', 'liquid.tech', 'telone.co.zw', 'cbz.co.zw', 'stanbicbank.co.zw',
            'fbc.co.zw', 'stewardbank.co.zw', 'nedbank.co.zw', 'zb.co.zw', 'ecocash.co.zw',
            'zimra.co.zw', 'nssa.org.zw', 'herald.co.zw', 'newsday.co.zw', 'chronicle.co.zw',
            'zimstat.co.zw', 'parlzim.gov.zw', 'opc.gov.zw', 'mhetas.ac.zw'
        ]

        print(f">> [IWACS] AcademicClassifier Initialized (Heuristic Neural Depth: 100%)")

        # Trusted Educational YouTube Channels
        self.educational_channels = [
            '@MITOpenCourseWare', '@freecodecamp', '@nesoacademy', 
            '@khanacademy', '@crashcourse', '@3blue1brown', 
            '@Veritasium', '@Vsauce', '@Kurzgesagt', 
            '@TheOrganicChemistryTutor', '@SmarterEveryDay', 
            '@PracticalEngineering', '@TEDEd', '@MarkRober',
            '@StanfordOnline', '@Harvard', '@UCTV'
        ]
        
        # Essential Infrastructure (Always Allow)
        self.infrastructure = [
            'localhost', '127.0.0.1', 'mitm.it', 'cloudflare.com'
        ]

        # Load AI Model
        self.model = None
        self.feature_names = None
        self._load_ai_model()

    def _load_ai_model(self):
        try:
            current_dir = os.path.dirname(os.path.abspath(__file__))
            model_path = os.path.join(current_dir, 'academic_model.pkl')
            features_path = os.path.join(current_dir, 'feature_names.joblib')
            
            if os.path.exists(model_path) and os.path.exists(features_path):
                self.model = joblib.load(model_path)
                self.feature_names = joblib.load(features_path)
                print(f">> [IWACS] AI Model Loaded Successfully")
        except Exception as e:
            print(f"!! [IWACS] Failed to load AI model: {e}")

    def _calculate_entropy(self, text):
        if not text: return 0
        entropy = 0
        for char in set(text):
            p_x = text.count(char) / len(text)
            entropy += - p_x * math.log2(p_x)
        return entropy

    def _extract_features(self, url):
        parsed = urlparse(url)
        domain = parsed.netloc if parsed.netloc else url
        path = parsed.path
        
        academic_keywords = ['edu', 'ac', 'scholar', 'research', 'univ', 'science', 'docs', 'learn', 'course', 'library', 'archive', 'journal', 'thesis', 'institute', 'academic']
        non_academic_keywords = [
            'game', 'video', 'movie', 'bet', 'social', 'chat', 'play', 'porn', 'stream', 'watch', 'shop', 'entertainment', 
            'soccer', 'football', 'sports', 'goal', 'score', 'goojara', 'facebook', 'instagram', 'tiktok', 'netflix', 
            'disney', 'hulu', 'malware', 'phish', 'scam', 'torrent', 'pirate', 'gambling', 'casino', 'poker', 'score808', 
            'koora', 'yalla', 'totalsportek', 'crypto', 'coin', 'trade', 'wallet', 'amazon', 'ebay', 'alibaba', 'aliexpress',
            'dating', 'tinder', 'badoo', 'match', 'music', 'mp3', 'download', 'crack', 'serial', 'keygen', 'vape', 'smoke',
            'vpn', 'proxy', 'unblock', 'tunnel', 'psiphon', 'torproject', 'hotspot'
        ]
        
        return {
            'url_length': len(url),
            'dot_count': domain.count('.'),
            'subdomain_depth': len(domain.split('.')) - 2,
            'digit_count': sum(c.isdigit() for c in domain),
            'special_char_count': sum(not c.isalnum() and c != '.' for c in domain),
            'is_https': 1 if url.startswith('https') else 0,
            'domain_entropy': self._calculate_entropy(domain),
            'path_entropy': self._calculate_entropy(path),
            'has_academic_keyword': 1 if any(kw in domain.lower() or kw in path.lower() for kw in academic_keywords) else 0,
            'has_non_academic_keyword': 1 if any(kw in domain.lower() or kw in path.lower() for kw in non_academic_keywords) else 0,
            'is_edu_tld': 1 if domain.endswith('.edu') or '.edu.' in domain or domain.endswith('.ac.zw') else 0,
            'is_org_tld': 1 if domain.endswith('.org') or '.org.' in domain or domain.endswith('.org.zw') else 0,
            'is_gov_tld': 1 if domain.endswith('.gov') or '.gov.' in domain or domain.endswith('.gov.zw') else 0,
            'is_com_tld': 1 if domain.endswith('.com') or '.com.' in domain else 0
        }

    def classify(self, url, referer=None):
        # Handle schemeless URLs
        if not re.match(r'^[a-zA-Z]+://', url):
            url_for_parsing = "http://" + url
        else:
            url_for_parsing = url
            
        try:
            parsed_url = urlparse(url_for_parsing)
            domain = parsed_url.netloc.lower()
            if not domain: domain = url_for_parsing.lower()
        except:
            domain = url_for_parsing.lower()
        
        # 1. Check Infrastructure (Dashboard, Proxy Config)
        for infra in self.infrastructure:
            if infra in domain:
                return 'Infrastructure'
                
        # 2. Check Approved TLDs (Regex Match)
        for pattern in self.approved_tlds:
            if re.match(pattern, domain):
                return 'Academic'
                
        # 3. Check Specific Approved Domains (Containment Match)
        for approved in self.approved_domains:
            if approved in domain:
                if any(x in domain for x in ['google.com', 'bing.com', 'duckduckgo.com']):
                    return 'Search Engines'
                if any(x in domain for x in ['slack.com', 'trello.com', 'notion.so', 'asana.com', 'microsoft.com', 'apple.com', 'ibm.com', 'oracle.com']):
                    return 'Professional & Corporate'
                return 'Academic'
        
        # 4. Keyword-based Categorization (High Priority)
        # Social Media
        if any(x in domain for x in ['facebook', 'instagram', 'tiktok', 'twitter', 'x.com', 'snapchat', 'pinterest']):
            return 'Social Media'
        
        # Streaming & Movies
        if any(x in domain for x in ['netflix', 'hulu', 'disney', 'youtube', 'vimeo', 'spotify', 'goojara', 'fmovies']):
            return 'Entertainment & Streaming'
        
        # Sports Streaming
        if any(x in domain for x in ['score808', 'koora', 'yalla-shoot', 'totalsportek', 'hesgoal', 'footybite', 'vipleague', 'livetv.sx', 'beinsports', 'supersport']):
            return 'Sports Streaming'
        
        # Gambling & Gaming
        if any(x in domain for x in ['bet365', 'casino', 'poker', 'gambling', 'roblox', 'epicgames', 'steampowered', 'nintendo']):
            return 'Gambling & Gaming'
            
        # Adult Content
        if any(x in domain for x in ['porn', 'xvideos', 'tinder', 'onlyfans']):
            return 'Adult Content'
            
        # VPN & Proxy Evasion (High Priority Security)
        if any(x in domain for x in ['vpn', 'proxy', 'unblock', 'tunnel', 'hidemyass', 'nordvpn', 'expressvpn', 'surfshark', 'windscribe', 'protonvpn', 'hotspotshield', 'psiphon', 'torproject', 'proxysite', 'kproxy', 'zenmate']):
            return 'Security Threat / VPN Proxy'
            
        # Malicious & P2P
        if any(x in domain for x in ['malware', 'phish', 'scam', 'torrent', 'pirate', 'thepiratebay', '1337x']):
            return 'Security Threat / P2P'

        # 5. Selective YouTube Whitelisting
        if 'youtube.com' in domain or 'youtu.be' in domain:
            # A. Allow YouTube Homepage and Search (to allow finding educational content)
            if url.strip('/') == 'https://www.youtube.com' or 'youtube.com/?' in url or '/results' in url:
                return 'Academic'

            # B. Check if the URL itself is a whitelisted channel page
            if any(channel.lower() in url.lower() for channel in self.educational_channels):
                return 'Academic'
            
            # C. Check if the referer is a whitelisted channel (for video playback)
            if referer and any(channel.lower() in referer.lower() for channel in self.educational_channels):
                return 'Academic'
            
            # D. Allow essential YouTube static assets/APIs if they are part of a trusted session
            if any(x in url for x in ['/s/player/', '/yts/', '/generate_204', '/api/stats/', '/youtubei/v1/']):
                if referer and 'youtube.com' in referer:
                    return 'Academic'

            return 'Entertainment & Streaming'
                
        # 6. AI CLASSIFICATION (Fallback)
        if self.model and self.feature_names:
            try:
                features = self._extract_features(url_for_parsing)
                X = pd.DataFrame([features])[self.feature_names]
                prediction = self.model.predict(X)[0]
                probabilities = self.model.predict_proba(X)[0]
                confidence = probabilities[prediction]
                
                # Only allow if AI is very confident it is Academic (>= 75%)
                if prediction == 1 and confidence >= 0.75:
                    return 'Academic'
                else:
                    # Try to refine the reason for non-academic
                    if features['has_non_academic_keyword']:
                        # Determine which keyword matched
                        non_academic_keywords = [
                            'game', 'video', 'movie', 'bet', 'social', 'chat', 'play', 'porn', 'stream', 'watch', 'shop', 'entertainment', 
                            'soccer', 'football', 'sports', 'goal', 'score', 'goojara', 'facebook', 'instagram', 'tiktok', 'netflix', 
                            'disney', 'hulu', 'malware', 'phish', 'scam', 'torrent', 'pirate', 'gambling', 'casino', 'poker', 'score808', 
                            'koora', 'yalla', 'totalsportek', 'vpn', 'proxy', 'unblock', 'psiphon', 'tunnel'
                        ]
                        for kw in non_academic_keywords:
                            if kw in domain.lower():
                                if kw in ['vpn', 'proxy', 'unblock', 'psiphon', 'tunnel']: return 'Security Threat / VPN Proxy'
                                if kw in ['game', 'play']: return 'Gaming'
                                if kw in ['movie', 'video', 'stream', 'netflix', 'goojara', 'hulu', 'disney']: return 'Entertainment & Streaming'
                                if kw in ['bet', 'gambling', 'casino', 'poker']: return 'Gambling'
                                if kw in ['social', 'facebook', 'instagram', 'tiktok']: return 'Social Media'
                                if kw in ['porn']: return 'Adult Content'
                                if kw in ['malware', 'phish', 'scam', 'torrent', 'pirate']: return 'Security Threat / P2P'
                                if kw in ['soccer', 'football', 'sports', 'goal', 'score', 'score808']: return 'Sports Streaming'
                    
                    return 'Non-Academic'
            except Exception as e:
                print(f"!! [IWACS] AI Classification Error: {e}")

        # 7. DEFAULT: ZERO-TRUST FALLBACK
        # If we reach here, the site is unknown/unclassified. 
        # In Maximum Enforcement Mode, we block by default.
        return 'Non-Academic'

    def get_policy_decision(self, category):
        """
        In Strict Mode, only 'Academic', 'Infrastructure', 'Search Engines', 
        and 'Professional & Corporate' are allowed.
        """
        allowed_categories = ['Academic', 'Infrastructure', 'Search Engines', 'Professional & Corporate']
        
        if category in allowed_categories:
            return False, None
            
        reasons = {
            'Social Media': "Restricted: Social Media access is prohibited during academic hours.",
            'Entertainment & Streaming': "Restricted: High-bandwidth entertainment and movie streaming is blocked.",
            'Gambling & Gaming': "Restricted: Gambling and online gaming sites are prohibited on this network.",
            'Adult Content': "Restricted: Adult content is strictly prohibited by institutional policy.",
            'Security Threat / VPN Proxy': "Security Threat: Unauthorized VPN or Proxy bypass tool detected. Access is strictly prohibited to maintain network integrity.",
            'Security Threat / P2P': "Restricted: This site is flagged as a potential security threat or illegal P2P service.",
            'Gaming': "Restricted: Online gaming is not permitted.",
            'Gambling': "Restricted: Gambling is strictly prohibited.",
            'Sports Streaming': "Restricted: Live sports streaming is prohibited.",
            'Non-Academic': "Restricted: This content is classified as non-academic and is currently blocked."
        }
        
        reason = reasons.get(category, "Restricted: Content policy violation.")
        return True, reason

