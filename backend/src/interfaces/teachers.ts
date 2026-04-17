// Interfaces de maestros (no son modelos Mongoose)

export interface CreateTeacherBody {
    email: string;
    password: string;
    firstName: string;
    lastName: string;
    employeeNumber: string;
    careerId: string;
}

export interface UpdateTeacherBody {
    firstName?: string;
    lastName?: string;
    careerId?: string;
}

export interface TeacherFilters {
    careerId?: string;
    search?: string;
    page?: number;
    limit?: number;
}