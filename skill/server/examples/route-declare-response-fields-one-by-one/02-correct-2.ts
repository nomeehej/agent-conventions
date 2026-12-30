// src/module/user/_function/build-user-response.ts
import type {User} from "@/module/user/_type/user";
import type {UserResponse} from "@/module/user/user.schema";

// [!code ++]
export const buildUserResponse = (user: User): UserResponse => ({id: user.id, name: user.name, role: user.role});
