// Script to help create .env file
const fs = require('fs');
const path = require('path');
const readline = require('readline');

const rl = readline.createInterface({
    input: process.stdin,
    output: process.stdout
});

const envPath = path.join(__dirname, '.env');
const envExamplePath = path.join(__dirname, '.env.example');

console.log('\n📝 Creating .env file for database configuration...\n');

// Check if .env already exists
if (fs.existsSync(envPath)) {
    rl.question('.env file already exists. Overwrite? (y/n): ', (answer) => {
        if (answer.toLowerCase() !== 'y') {
            console.log('Cancelled.');
            rl.close();
            return;
        }
        createEnvFile();
    });
} else {
    createEnvFile();
}

function createEnvFile() {
    const questions = [
        { key: 'DB_HOST', prompt: 'MySQL Host (default: localhost): ', default: 'localhost' },
        { key: 'DB_USER', prompt: 'MySQL User (default: root): ', default: 'root' },
        { key: 'DB_PASSWORD', prompt: 'MySQL Password (press Enter if no password): ', default: '' },
        { key: 'DB_NAME', prompt: 'Database Name (default: complaint_management): ', default: 'complaint_management' },
        { key: 'JWT_SECRET', prompt: 'JWT Secret Key (default: your-secret-key): ', default: 'your-secret-key' },
        { key: 'PORT', prompt: 'Server Port (default: 5000): ', default: '5000' }
    ];

    const envVars = {};
    let currentIndex = 0;

    function askQuestion() {
        if (currentIndex >= questions.length) {
            writeEnvFile(envVars);
            return;
        }

        const question = questions[currentIndex];
        rl.question(question.prompt, (answer) => {
            envVars[question.key] = answer.trim() || question.default;
            currentIndex++;
            askQuestion();
        });
    }

    askQuestion();
}

function writeEnvFile(envVars) {
    let content = '# Database Configuration\n';
    content += `DB_HOST=${envVars.DB_HOST}\n`;
    content += `DB_USER=${envVars.DB_USER}\n`;
    content += `DB_PASSWORD=${envVars.DB_PASSWORD}\n`;
    content += `DB_NAME=${envVars.DB_NAME}\n\n`;
    content += '# JWT Secret Key\n';
    content += `JWT_SECRET=${envVars.JWT_SECRET}\n\n`;
    content += '# Server Port\n';
    content += `PORT=${envVars.PORT}\n`;

    fs.writeFileSync(envPath, content);
    console.log('\n✓ .env file created successfully!');
    console.log(`\nLocation: ${envPath}\n`);
    rl.close();
}




