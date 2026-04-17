import fs from 'fs';
import path from 'path';

const dir = 'c:/Users/Cesar/Documents/SWAG_new/frontend/src/pages/estudiante';

fs.readdirSync(dir).forEach(file => {
    if (file.endsWith('.jsx')) {
        const filePath = path.join(dir, file);
        let content = fs.readFileSync(filePath, 'utf8');
        content = content.replace(/"\.\.\/\.\.\/\.\.\/services/g, '"../../services');
        fs.writeFileSync(filePath, content, 'utf8');
        console.log(`Fixed imports in ${file}`);
    }
});
