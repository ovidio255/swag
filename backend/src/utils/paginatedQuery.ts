import { Model, FilterQuery, PopulateOptions } from 'mongoose';

export interface PaginationParams {
    page?: number;
    limit?: number;
}

export interface PaginatedResult<T> {
    data: T[];
    total: number;
    page: number;
    limit: number;
}

export const paginatedQuery = async <T>(
    model: Model<T>,
    query: FilterQuery<T>,
    opts: {
        page?: number;
        limit?: number;
        populate?: (string | PopulateOptions)[];
        sort?: Record<string, 1 | -1>;
        select?: string;
    } = {}
): Promise<PaginatedResult<T>> => {
    const { page = 1, limit = 20, populate = [], sort, select = '-__v' } = opts;

    let findQuery = model.find(query).skip((page - 1) * limit).limit(limit);
    for (const p of populate) {
        findQuery = findQuery.populate(p as PopulateOptions);
    }
    if (sort) findQuery = findQuery.sort(sort);
    if (select) findQuery = findQuery.select(select);

    const [data, total] = await Promise.all([
        findQuery.exec(),
        model.countDocuments(query),
    ]);

    return { data: data as T[], total, page, limit };
};
