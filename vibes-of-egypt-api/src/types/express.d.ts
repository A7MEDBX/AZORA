export interface AdminUser {
  id: string;
  email: string;
}

declare global {
  namespace Express {
    interface Request {
      requestId?: string;
      adminUser?: AdminUser;
      adminTokenJti?: string;
      adminTokenExp?: number;
    }
  }
}

export {};
