// Interfaces de estudiantes (no son modelos Mongoose)

export interface CreateStudentBody {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    studentNumber: string;
    careerId: string;
    term: number;
}

export interface UpdateStudentBody {
    firstName?: string;
    lastName?: string;
    careerId?: string;
    term?: number;
}

export interface StudentFilters {
    careerId?: string;
    term?: number;
    search?: string;
    page?: number;
    limit?: number;
}