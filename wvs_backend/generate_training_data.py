import pandas as pd
import numpy as np
import re
import math
from urllib.parse import urlparse

# 1. Configuration: Domains for training
ACADEMIC_DOMAINS = [
    'mit.edu', 'harvard.edu', 'ox.ac.uk', 'stanford.edu', 'scholar.google.com',
    'researchgate.net', 'jstor.org', 'ieee.org', 'arxiv.org', 'wikipedia.org',
    'khanacademy.org', 'coursera.org', 'edx.org', 'udemy.com', 'stackoverflow.com',
    'github.com', 'docs.python.org', 'react.dev', 'nodejs.org', 'npm.js',
    'britannica.com', 'loc.gov', 'archive.org', 'huggingface.co', 'openai.com',
    'claude.ai', 'gemini.google.com', 'hit.ac.zw', 'uz.ac.zw', 'msu.ac.zw',
    'overleaf.com', 'zotero.org', 'mendeley.com', 'sciencedirect.com', 'nature.com',
    'springer.com', 'scopus.com', 'acm.org', 'cambridge.org', 'wiley.com',
    'sciencedirect.com', 'elsevier.com', 'tandfonline.com', 'frontiersin.org',
    'sagepub.com', 'mdpi.com', 'oup.com', 'lms.hit.ac.zw', 'moodle.org',
    'blackboard.com', 'canvaslms.com', 'instructure.com', 'schoology.com',
    'piazza.com', 'turnitin.com', 'grammarly.com', 'overleaf.com',
    'duolingo.com', 'memrise.com', 'quizlet.com', 'ankiweb.net',
    'wolframalpha.com', 'symbolab.com', 'desmos.com', 'geogebra.org',
    'kaggle.com', 'codewars.com', 'hackerrank.com', 'leetcode.com',
    'freecodecamp.org', 'w3schools.com', 'geeksforgeeks.org', 'tutorialspoint.com',
    'medium.com', 'dev.to', 'hashnode.com', 'towardsdatascience.com',
    'jetbrains.com', 'intellij.com', 'pycharm.com', 'visualstudio.com',
    'code.visualstudio.com', 'android.com', 'developer.android.com',
    'gradle.org', 'maven.apache.org', 'docker.com', 'kubernetes.io',
    # Engineering & CAD
    'autodesk.com', 'mathworks.com', 'mathlab.com', 'solidworks.com', 'ni.com',
    'ti.com', 'st.com', 'arm.com', 'intel.com', 'nvidia.com', 'amd.com',
    # Medical & Bio
    'nih.gov', 'cdc.gov', 'who.int', 'mayoclinic.org', 'medscape.com',
    'thelancet.com', 'nejm.org', 'bmj.com', 'biomedcentral.com',
    # Law & Policy
    'westlaw.com', 'lexisnexis.com', 'findlaw.com', 'un.org', 'worldbank.org',
    # Business & News
    'bloomberg.com', 'reuters.com', 'hbr.org', 'wsj.com', 'ft.com', 'forbes.com',
    'economist.com', 'hbr.org', 'entrepreneur.com',
    # Major Corporate/Work
    'microsoft.com', 'apple.com', 'google.com', 'ibm.com', 'oracle.com', 
    'sap.com', 'salesforce.com', 'adobe.com', 'cisco.com', 'hp.com', 'dell.com',
    'slack.com', 'zoom.us', 'asana.com', 'monday.com', 'trello.com',
    'bitbucket.org', 'atlassian.com', 'jira.com', 'confluence.com',
    # Zimbabwean Corporate & Services
    'okzimbabwe.com', 'okzimbabwe.co.zw', 'tm-picknpay.co.zw', 'spar.co.zw',
    'edgars.co.zw', 'jet.co.zw', 'econet.co.zw', 'netone.co.zw', 'telecel.co.zw',
    'zol.co.zw', 'liquid.tech', 'telone.co.zw', 'cbz.co.zw', 'stanbicbank.co.zw',
    'fbc.co.zw', 'stewardbank.co.zw', 'nedbank.co.zw', 'zb.co.zw', 'ecocash.co.zw',
    'zimra.co.zw', 'nssa.org.zw', 'herald.co.zw', 'newsday.co.zw', 'chronicle.co.zw'
]

NON_ACADEMIC_DOMAINS = [
    'facebook.com', 'instagram.com', 'twitter.com', 'x.com', 'tiktok.com',
    'netflix.com', 'disneyplus.com', 'twitch.tv', 'youtube.com', 'spotify.com',
    'steampowered.com', 'roblox.com', 'epicgames.com', 'reddit.com', '9gag.com',
    'bet365.com', 'pokerstars.com', 'pornhub.com', 'xvideos.com', 'tinder.com',
    'amazon.com', 'ebay.com', 'aliexpress.com', 'walmart.com', 'booking.com',
    'tripadvisor.com', 'espn.com', 'bleacherreport.com', 'ign.com', 'gamespot.com',
    'hulu.com', 'hbomax.com', 'vimeo.com', 'dailymotion.com', 'soundcloud.com',
    'ea.com', 'ubisoft.com', 'nintendo.com', 'playstation.com', 'xbox.com',
    'discord.com', 'whatsapp.com', 'telegram.org', 'snapchat.com', 'pinterest.com',
    'tumblr.com', 'linkedin.com', 'quora.com', 'medium.com', 'buzzfeed.com',
    'tmz.com', 'eonline.com', 'variety.com', 'hollywoodreporter.com',
    'zillow.com', 'realtor.com', 'expedia.com', 'kayak.com', 'airbnb.com',
    'uber.com', 'lyft.com', 'doordash.com', 'ubereats.com', 'grubhub.com',
    'draftkings.com', 'fanduel.com', '888poker.com', 'williamhill.com',
    'goojara.to', 'goojara.li', 'fmovies.to', '123movies.com', 'lookmovie.foundation',
    'soap2day.to', 'primewire.mx', 'putlocker.vc', 'yesmovies.ag',
    'totalsportek.com', 'hesgoal.com', 'footybite.to', 'liveonscore.tv',
    'ronaldo7.net', 'vipbox.lc', 'buffstreams.sx', 'sportshub.stream',
    'kora-star.tv', 'yalla-shoot.com', 'koora.com', 'livesoccertv.com',
    # Malicious/P2P/Gambling
    'thepiratebay.org', '1337x.to', 'rarbg.to', 'yts.mx', 'kickasstorrents.to',
    'bwin.com', 'ladbrokes.com', '888.com', 'casino.com', 'poker.com',
    'malware.com', 'phishing.net', 'scam-site.biz', 'adware.tech'
]

# Helper to calculate Shannon entropy
def calculate_entropy(text):
    if not text:
        return 0
    entropy = 0
    for char in set(text):
        p_x = text.count(char) / len(text)
        entropy += - p_x * math.log2(p_x)
    return entropy

# Feature extraction function
def extract_features(url, label):
    parsed = urlparse(url)
    domain = parsed.netloc if parsed.netloc else url
    
    academic_keywords = ['edu', 'ac', 'scholar', 'research', 'univ', 'science', 'docs', 'learn', 'course', 'library', 'archive']
    non_academic_keywords = ['game', 'video', 'movie', 'bet', 'social', 'chat', 'play', 'porn', 'stream', 'watch', 'shop', 'entertainment', 'soccer', 'football', 'sports', 'goal', 'score', 'goojara', 'facebook', 'instagram', 'tiktok', 'netflix', 'disney', 'hulu', 'malware', 'phish', 'scam', 'torrent', 'pirate', 'gambling', 'casino', 'poker']
    
    features = {
        'url': url,
        'url_length': len(url),
        'dot_count': domain.count('.'),
        'digit_count': sum(c.isdigit() for c in domain),
        'special_char_count': sum(not c.isalnum() and c != '.' for c in domain),
        'is_https': 1 if url.startswith('https') else 0,
        'domain_entropy': calculate_entropy(domain),
        'has_academic_keyword': 1 if any(kw in domain.lower() for kw in academic_keywords) else 0,
        'has_non_academic_keyword': 1 if any(kw in domain.lower() for kw in non_academic_keywords) else 0,
        'is_edu_tld': 1 if domain.endswith('.edu') or '.edu.' in domain else 0,
        'is_org_tld': 1 if domain.endswith('.org') or '.org.' in domain else 0,
        'is_com_tld': 1 if domain.endswith('.com') or '.com.' in domain else 0,
        'label': label # 1 for Academic, 0 for Non-Academic
    }
    return features

# 2. Generate Dataset
data = []

# Add Academic samples (with some variants)
for domain in ACADEMIC_DOMAINS:
    data.append(extract_features(f"https://{domain}", 1))
    data.append(extract_features(f"http://www.{domain}/courses/cs101", 1))
    data.append(extract_features(f"https://sub.{domain}/research/paper.pdf", 1))
    data.append(extract_features(f"https://library.{domain}/search", 1))
    data.append(extract_features(f"https://portal.{domain}/student/dashboard", 1))
    data.append(extract_features(f"http://{domain}/admissions", 1))

# Add Non-Academic samples (with some variants)
for domain in NON_ACADEMIC_DOMAINS:
    data.append(extract_features(f"https://{domain}", 0))
    data.append(extract_features(f"http://www.{domain}/watch?v=xyz", 0))
    data.append(extract_features(f"https://{domain}/games/play/free", 0))
    data.append(extract_features(f"https://m.{domain}/home", 0))
    data.append(extract_features(f"http://cdn.{domain}/assets/video.mp4", 0))
    data.append(extract_features(f"https://{domain}/login/external", 0))

# 3. Save to CSV
df = pd.DataFrame(data)
df = df.sample(frac=1).reset_index(drop=True) # Shuffle
df.to_csv('academic_dataset.csv', index=False)

print(f">> [IWACS] Generated dataset with {len(df)} samples.")
print(f">> [IWACS] Academic samples: {len(df[df['label'] == 1])}")
print(f">> [IWACS] Non-Academic samples: {len(df[df['label'] == 0])}")
print(">> [IWACS] File saved as 'academic_dataset.csv'")
