import { z } from "zod";
import { ProfessionalDocumentType } from "../../generated/prisma/enums";
import { isoDateOnlyStringSchema } from "../../shared/utils/date";

const professionalDocumentSchema = z.object({
  documentType: z.enum(ProfessionalDocumentType, {
    message: "Tipo de documento profissional inválido",
  }),
  documentNumber: z.string().min(1, "Número do documento é obrigatório"),
  issuer: z.string().optional(),
  issuerState: z.string().optional(),
  issuedAt: isoDateOnlyStringSchema("Data de emissão inválida (use YYYY-MM-DD)").optional(),
  expiresAt: isoDateOnlyStringSchema("Data de validade inválida (use YYYY-MM-DD)").optional(),
  isPrimary: z.boolean().optional(),
  isActive: z.boolean().optional(),
  notes: z.string().optional(),
});

export const createUserSchema = z.object({
  fullName: z.string().min(3, "O nome deve ter no mínimo 3 caracteres"),
  email: z.string().email("Endereço de e-mail inválido"),
  cpf: z
    .string()
    .transform((val) => val.replace(/\D/g, ""))
    .refine((val) => val.length === 11, "CPF deve conter exatamente 11 dígitos numéricos"),
  birthDate: isoDateOnlyStringSchema("Data de nascimento inválida (use YYYY-MM-DD)"),
  phone: z.string().optional(),

  zipCode: z.string(),
  streetAddress: z.string(),
  number: z.string().optional(),
  additionalInfo: z.string().optional(),
  neighborhood: z.string(),
  addressCity: z.string(),
  state: z.string(),

  roles: z
    .array(
      z.object({
        roleId: z.string().uuid("ID do cargo inválido"),
        facilities: z.array(z.string().uuid("ID da unidade inválido")),
        permissionIds: z.array(z.string().uuid("ID da permissão inválido")),
      })
    )
    .min(1, "O usuário precisa ter ao menos um cargo associado"),

  professionalDocuments: z.array(professionalDocumentSchema).optional(),
});

export const resendActivationSchema = z.object({
  cpf: z
    .string()
    .transform((val) => val.replace(/\D/g, ""))
    .refine((val) => val.length === 11, "CPF deve conter exatamente 11 dígitos numéricos"),
  email: z.string().email("Endereço de e-mail inválido"),
  birthDate: isoDateOnlyStringSchema("Data de nascimento inválida (use YYYY-MM-DD)"),
});

export const confirmActivationSchema = z
  .object({
    token: z.string().min(1, "Token de ativação é obrigatório"),
    newPassword: z.string().min(6, "A nova senha deve ter no mínimo 6 caracteres"),
    confirmPassword: z.string(),
  })
  .refine((data) => data.newPassword === data.confirmPassword, {
    message: "As senhas não coincidem",
    path: ["confirmPassword"],
  });

export const updateUserSchema = z.object({
  fullName: z.string().min(3, "O nome deve ter no mínimo 3 caracteres"),
  email: z.string().email("Endereço de e-mail inválido"),
  cpf: z
    .string()
    .transform((val) => val.replace(/\D/g, ""))
    .refine((val) => val.length === 11, "CPF deve conter exatamente 11 dígitos numéricos"),
  birthDate: isoDateOnlyStringSchema("Data de nascimento inválida (use YYYY-MM-DD)"),
  phone: z.string().optional(),

  zipCode: z.string(),
  streetAddress: z.string(),
  number: z.string().optional(),
  additionalInfo: z.string().optional(),
  neighborhood: z.string(),
  addressCity: z.string(),
  state: z.string(),

  roles: z
    .array(
      z.object({
        roleId: z.string().uuid("ID do cargo inválido"),
        facilities: z.array(z.string().uuid("ID da unidade inválido")),
        permissionIds: z.array(z.string().uuid("ID da permissão inválido")),
      })
    )
    .min(1, "O usuário precisa ter ao menos um cargo associado"),

  professionalDocuments: z.array(professionalDocumentSchema).optional(),
});

export type CreateUserInput = z.infer<typeof createUserSchema>;
export type ResendActivationInput = z.infer<typeof resendActivationSchema>;
export type ConfirmActivationInput = z.infer<typeof confirmActivationSchema>;
export type UpdateUserInput = z.infer<typeof updateUserSchema>;
