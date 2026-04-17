import fs from 'fs';
import path from 'path';

const srcDirs = [
    'c:/Users/Cesar/Documents/SWAG_new/frontend/src/pages',
    'c:/Users/Cesar/Documents/SWAG_new/frontend/src/components',
    'c:/Users/Cesar/Documents/SWAG_new/frontend/src'
];

const replacements = [
    { from: /getGroupStudents/g, to: 'getGroupStudents' },
    { from: /getStudentGroupsByNumber/g, to: 'getStudentGroupsByNumber' },
    { from: /getStudentScheduleByNumber/g, to: 'getStudentScheduleByNumber' },
    { from: /getStudentSchedule/g, to: 'getStudentSchedule' },
    { from: /getStudentAttendanceByNumber/g, to: 'getStudentAttendanceByNumber' },
    { from: /getStudentAttendance/g, to: 'getStudentAttendance' },
    // Also patch anything like `.matricula` remaining inside jsx
    { from: /alumno\.matricula/g, to: 'alumno.studentNumber' },
    { from: /profesor\.numeroEmpleado/g, to: 'profesor.employeeNumber' }
];

function walk(dir, callback) {
    if (!fs.existsSync(dir)) return;
    fs.readdirSync(dir).forEach(f => {
        const dirPath = path.join(dir, f);
        if (fs.statSync(dirPath).isDirectory()) {
            walk(dirPath, callback);
        } else {
            callback(path.join(dir, f));
        }
    });
}

const doReplace = (filePath) => {
    if (filePath.endsWith('.js') || filePath.endsWith('.jsx')) {
        let content = fs.readFileSync(filePath, 'utf8');
        let modified = false;
        for (const rule of replacements) {
            if (rule.from.test(content)) {
                content = content.replace(rule.from, rule.to);
                modified = true;
            }
        }
        if (modified) {
            fs.writeFileSync(filePath, content, 'utf8');
            console.log(`Updated remaining function calls in ${filePath}`);
        }
    }
}

srcDirs.forEach(dir => walk(dir, doReplace));
