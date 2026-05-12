import sys
import os
import unittest.mock as mock

# Add the backend directory to sys.path
backend_dir = r'c:\Users\user\Documents\Part 4.2\Capstone_Design_Project\IWACS\HIT400 project\wvs_system _file\wvs_system _file\wvs_system\iwacs_backend'
sys.path.append(backend_dir)

import mysql_init

# Mock getpass.getpass to return the password found in config.py
with mock.patch('getpass.getpass', return_value='root'):
    mysql_init.initialize_database()
