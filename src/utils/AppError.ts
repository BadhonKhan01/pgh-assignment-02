interface IErrorDetail {
    field: string;
    message: string;
}

class AppError extends Error {
    statusCode: number;
    errors?: IErrorDetail[];

    constructor(statusCode: number, message: string, errors?: IErrorDetail[]) {
        super(message);

        this.statusCode = statusCode;
        if (errors !== undefined) {
            this.errors = errors;
        }
        this.name = "AppError";

        Error.captureStackTrace(this, this.constructor);
    }
}

export default AppError;
