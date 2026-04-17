import fs from 'fs';
import path from 'path';

const srcDir = 'c:/Users/Cesar/Documents/SWAG_new/frontend/src/pages';
const srcDir2 = 'c:/Users/Cesar/Documents/SWAG_new/frontend/src/components';
const srcDir3 = 'c:/Users/Cesar/Documents/SWAG_new/frontend/src';

const replacements = [
    // Students
    { from: /createStudent/g, to: 'createStudent' },
    { from: /getStudents/g, to: 'getStudents' },
    { from: /obtenerAlumnoPor(Id|Matricula)/g, to: 'getStudentById' }, // might need special care
    { from: /getStudentGroups/g, to: 'getStudentGroups' },
    { from: /updateStudent/g, to: 'updateStudent' },
    { from: /deleteStudent/g, to: 'deleteStudent' },
    // Teachers
    { from: /createTeacher/g, to: 'createTeacher' },
    { from: /getTeachers/g, to: 'getTeachers' },
    { from: /getTeacherById/g, to: 'getTeacherById' },
    { from: /getTeacherGroups/g, to: 'getTeacherGroups' },
    { from: /updateTeacher/g, to: 'updateTeacher' },
    { from: /deleteTeacher/g, to: 'deleteTeacher' },
    // Subjects
    { from: /createSubject/g, to: 'createSubject' },
    { from: /getSubjects/g, to: 'getSubjects' },
    { from: /updateSubject/g, to: 'updateSubject' },
    { from: /deleteSubject/g, to: 'deleteSubject' },
    // Groups
    { from: /createGroup/g, to: 'createGroup' },
    { from: /getGroups/g, to: 'getGroups' },
    { from: /getGroupStudents/g, to: 'getGroupStudents' },
    { from: /enrollStudentInGroup/g, to: 'enrollStudentInGroup' },
    { from: /removeStudentFromGroup/g, to: 'removeStudentFromGroup' },
    { from: /updateGroup/g, to: 'updateGroup' },
    { from: /deleteGroup/g, to: 'deleteGroup' },
    // Schedules
    { from: /createSchedule/g, to: 'createSchedule' },
    { from: /getSchedules/g, to: 'getSchedules' },
    { from: /updateSchedule/g, to: 'updateSchedule' },
    { from: /deleteSchedule/g, to: 'deleteSchedule' },
    // Enrollments
    { from: /createEnrollment/g, to: 'createEnrollment' },
    { from: /getEnrollments/g, to: 'getEnrollments' },
    { from: /updateEnrollmentStatus/g, to: 'updateEnrollmentStatus' },
    // Attendance
    { from: /markAttendance/g, to: 'markAttendance' },
    { from: /getAttendance/g, to: 'getAttendance' },
    { from: /updateAttendance/g, to: 'updateAttendance' }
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
            console.log(`Updated function calls in ${filePath}`);
        }
    }
}

walk(srcDir, doReplace);
walk(srcDir2, doReplace);
walk(srcDir3, doReplace);
