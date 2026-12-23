import type { AuditCategory, AuditSeverity } from "@/generated/prisma/enums";

export type ID = string;

/** Data de calendário sem hora e sem fuso: "YYYY-MM-DD" */
export type IsoDateOnly = string;
/** Instante UTC completo (ISO 8601): "YYYY-MM-DDTHH:mm:ss.sssZ" */
export type IsoTimestamp = string;

// GEO

export interface CityOutput {
  id: ID;
  name: string;
  state: string | null;
  country: string;
}

export interface FacilityOutput {
  id: ID;
  name: string;
  description: string | null;
  cnes: string | null;
  phone: string | null;
  isActive: boolean;
  cityId: string | null;
}

// PERMISSIONS

export type PermissionScopeMode = "GLOBAL" | "FACILITY" | "OWN";

export type UserRoleScopeMode = "GLOBAL" | "FACILITY_SET";

export interface PermissionOutput {
  id: ID;
  name: string;
  displayName: string;
  description: string | null;
  scopeMode: PermissionScopeMode;
}

export interface RoleWithPermissionsOutput {
  id: ID;
  name: string;
  displayName: string;
  description: string | null;
  category: string;
  governanceLevel: string;
  permissions: PermissionOutput[];
}

// USERS

export type RoleCategory = "FUNCTIONAL" | "ADMINISTRATIVE";

export type GovernanceLevel = "ROOT" | "SUPER_ADMIN" | "SYSTEM_ADMIN" | "MANAGER";

export type ProfessionalDocumentType =
  | "CRM"
  | "CRMV"
  | "CRO"
  | "COREN"
  | "CREFITO"
  | "CREF"
  | "CRP"
  | "CRA"
  | "CREA"
  | "CAU"
  | "OAB"
  | "RQE"
  | "OTHER";

export interface UserRolePayload {
  roleId: string;
  facilities?: string[] | undefined;
  permissionIds?: string[] | undefined;
}

export interface UserRoleDetailPayload {
  roleName: string;
  facilities?: string[] | undefined;
  permissionNames?: string[] | undefined;
}

export interface UserProfessionalDocumentPayload {
  documentType: ProfessionalDocumentType;
  documentNumber: string;
  issuer?: string | undefined;
  issuerState?: string | undefined;
  issuedAt?: IsoDateOnly | undefined;
  expiresAt?: IsoDateOnly | undefined;
  isPrimary?: boolean | undefined;
  isActive?: boolean | undefined;
  notes?: string | undefined;
}

export interface UserDetailPayload {
  fullName: string;
  email: string;
  cpf: string;
  birthDate: IsoDateOnly;
  phone?: string | undefined;

  zipCode?: string | undefined;
  streetAddress?: string | undefined;
  number?: string | undefined;
  additionalInfo?: string | undefined;
  neighborhood?: string | undefined;
  addressCity?: string | undefined;
  state?: string | undefined;

  roles: UserRoleDetailPayload[];
  professionalDocuments?: UserProfessionalDocumentPayload[] | undefined;
}

export interface CreateUserPayload {
  fullName: string;
  email: string;
  cpf: string;
  birthDate: IsoDateOnly;
  phone?: string | undefined;

  zipCode: string;
  streetAddress: string;
  number?: string | undefined;
  additionalInfo?: string | undefined;
  neighborhood: string;
  addressCity: string;
  state: string;

  roles: UserRolePayload[];
  professionalDocuments?: UserProfessionalDocumentPayload[] | undefined;
}

export interface ResendActivationPayload {
  cpf: string;
  email: string;
  birthDate: IsoDateOnly;
}

export interface ConfirmActivationPayload {
  token: string;
  newPassword: string;
  confirmPassword: string;
}

// RESPONSES

export interface MessageResponse {
  message: string;
}

export interface CreateUserResponse {
  id: ID;
  message: string;
}

export interface UpdateUserPayload {
  fullName: string;
  email: string;
  cpf: string;
  birthDate: IsoDateOnly;
  phone?: string | undefined;

  zipCode: string;
  streetAddress: string;
  number?: string | undefined;
  additionalInfo?: string | undefined;
  neighborhood: string;
  addressCity: string;
  state: string;

  roles: UserRolePayload[];
  professionalDocuments?: UserProfessionalDocumentPayload[] | undefined;
}

export interface UserRoleEditDetail {
  roleId: string;
  roleName: string;
  facilities: string[];
  permissionNames?: string[] | undefined;
  facilityDetails?:
    | { id: string; name: string; cityId?: string | undefined; cityName?: string | undefined }[]
    | undefined;
  permissionDetails?: { id: string; name: string; displayName: string }[] | undefined;
}

export interface UserEditData {
  fullName: string;
  email: string;
  cpf: string;
  birthDate: IsoDateOnly;
  phone?: string | undefined;

  zipCode?: string | undefined;
  streetAddress?: string | undefined;
  number?: string | undefined;
  additionalInfo?: string | undefined;
  neighborhood?: string | undefined;
  addressCity?: string | undefined;
  state?: string | undefined;

  roles: UserRoleEditDetail[];
  professionalDocuments?: UserProfessionalDocumentPayload[] | undefined;
}

// AUDITS
export interface AuditOutput {
  id: string;
  origin: string;
  createdAt: IsoTimestamp;
  action: string;
  category: AuditCategory;
  severity: AuditSeverity;
  facilityName: string;
  performedByUserName: string;
}

export interface DetailAuditOutput extends AuditOutput {
  schemaVersion: string;
  entity: string;
  entityId: string;
  entityName: string;
  performedByUserId: string;
  performedByUserEmail: string;
  performedByRole: string;
  facilityId: string;

  ip: string;
  userAgent: string;
  before: Record<string, unknown>;
  after: Record<string, unknown>;
}

// COMMON SUPPLY CHAIN CONTACT & ADDRESS

export interface ContactPayload {
  email?: string | null | undefined;
  phone?: string | null | undefined;
  contactPerson?: string | null | undefined;
}

export interface AddressPayload {
  zipCode?: string | null | undefined;
  street?: string | null | undefined;
  number?: string | null | undefined;
  complement?: string | null | undefined;
  neighborhood?: string | null | undefined;
}

// MANUFACTURERS

export type ManufacturerContactPayload = ContactPayload;
export type ManufacturerAddressPayload = AddressPayload;

export interface CreateManufacturerPayload {
  name: string;
  tradeName?: string | null | undefined;
  cnpj?: string | null | undefined;
  stateRegistration?: string | null | undefined;
  country?: string | undefined;
  website?: string | null | undefined;
  regulatoryCode?: string | null | undefined;
  contact?: ManufacturerContactPayload | null | undefined;
  address?: ManufacturerAddressPayload | null | undefined;
  cityId?: string | null | undefined;
  isActive?: boolean | undefined;
}

export interface UpdateManufacturerPayload {
  name?: string | undefined;
  tradeName?: string | null | undefined;
  cnpj?: string | null | undefined;
  stateRegistration?: string | null | undefined;
  country?: string | undefined;
  website?: string | null | undefined;
  regulatoryCode?: string | null | undefined;
  contact?: ManufacturerContactPayload | null | undefined;
  address?: ManufacturerAddressPayload | null | undefined;
  cityId?: string | null | undefined;
  isActive?: boolean | undefined;
}

export interface ManufacturerOutput {
  id: ID;
  name: string;
  tradeName: string | null;
  cnpj: string | null;
  stateRegistration: string | null;
  country: string;
  website: string | null;
  regulatoryCode: string | null;
  contact: ManufacturerContactPayload | null;
  address: ManufacturerAddressPayload | null;
  cityId: string | null;
  city?: { id: ID; name: string; state: string | null } | null;
  isActive: boolean;
  isDeleted?: boolean;
  deletedAt?: IsoTimestamp | null;
  createdByUserId?: string | null;
  updatedByUserId?: string | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
  _count?: { items: number; batches: number };
}

export interface PaginatedManufacturersOutput {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: ManufacturerOutput[];
}

export interface QueryManufacturerPayload {
  page?: number | undefined;
  limit?: number | undefined;
  search?: string | undefined;
  cityId?: string | undefined;
  country?: string | undefined;
  isActive?: boolean | undefined;
  includeDeleted?: boolean | undefined;
  sortBy?: "name" | "tradeName" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export interface DeepSearchManufacturerPayload {
  page?: number | undefined;
  limit?: number | undefined;
  query?: string | undefined;
  name?: string | undefined;
  cnpj?: string | undefined;
  cityId?: string | undefined;
  country?: string | undefined;
  isActive?: boolean | undefined;
  includeDeleted?: boolean | undefined;
  sortBy?: "name" | "tradeName" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export interface ManufacturerItemOutput {
  id: ID;
  identifier: string;
  gtin: string | null;
  name: string;
  description: string | null;
  unitOfMeasurement: string;
  unitSize?: number | string | null | undefined;
  isActive: boolean;
  itemTypeId: string | null;
  itemType?: { id: ID; slug: string; title: string } | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export interface PaginatedManufacturerItemsOutput {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: ManufacturerItemOutput[];
}

// SUPPLIERS

export type SupplierContactPayload = ContactPayload;
export type SupplierAddressPayload = AddressPayload;

export interface CreateSupplierPayload {
  name: string;
  tradeName?: string | null | undefined;
  cnpj?: string | null | undefined;
  stateRegistration?: string | null | undefined;
  country?: string | undefined;
  website?: string | null | undefined;
  regulatoryCode?: string | null | undefined;
  contact?: SupplierContactPayload | null | undefined;
  address?: SupplierAddressPayload | null | undefined;
  cityId?: string | null | undefined;
  defaultLeadTimeDays?: number | null | undefined;
  minOrderValue?: number | null | undefined;
  paymentTerms?: string | null | undefined;
  notes?: string | null | undefined;
  isActive?: boolean | undefined;
}

export interface UpdateSupplierPayload {
  name?: string | undefined;
  tradeName?: string | null | undefined;
  cnpj?: string | null | undefined;
  stateRegistration?: string | null | undefined;
  country?: string | undefined;
  website?: string | null | undefined;
  regulatoryCode?: string | null | undefined;
  contact?: SupplierContactPayload | null | undefined;
  address?: SupplierAddressPayload | null | undefined;
  cityId?: string | null | undefined;
  defaultLeadTimeDays?: number | null | undefined;
  minOrderValue?: number | null | undefined;
  paymentTerms?: string | null | undefined;
  notes?: string | null | undefined;
  isActive?: boolean | undefined;
}

export interface SupplierOutput {
  id: ID;
  name: string;
  tradeName: string | null;
  cnpj: string | null;
  stateRegistration: string | null;
  country: string;
  website: string | null;
  regulatoryCode: string | null;
  contact: SupplierContactPayload | null;
  address: SupplierAddressPayload | null;
  cityId: string | null;
  city?: { id: ID; name: string; state: string | null } | null;
  defaultLeadTimeDays: number | null;
  minOrderValue: number | string | null;
  paymentTerms: string | null;
  notes: string | null;
  isActive: boolean;
  isDeleted?: boolean;
  deletedAt?: IsoTimestamp | null;
  createdByUserId?: string | null;
  updatedByUserId?: string | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
  _count?: { items: number; batches: number };
}

export interface PaginatedSuppliersOutput {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: SupplierOutput[];
}

export interface QuerySupplierPayload {
  page?: number | undefined;
  limit?: number | undefined;
  search?: string | undefined;
  cityId?: string | undefined;
  country?: string | undefined;
  isActive?: boolean | undefined;
  includeDeleted?: boolean | undefined;
  sortBy?: "name" | "tradeName" | "createdAt" | "defaultLeadTimeDays" | "minOrderValue" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export interface DeepSearchSupplierPayload {
  page?: number | undefined;
  limit?: number | undefined;
  query?: string | undefined;
  name?: string | undefined;
  cnpj?: string | undefined;
  cityId?: string | undefined;
  country?: string | undefined;
  isActive?: boolean | undefined;
  includeDeleted?: boolean | undefined;
  sortBy?: "name" | "tradeName" | "createdAt" | "defaultLeadTimeDays" | "minOrderValue" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export interface SupplierItemOutput {
  id: ID;
  identifier: string;
  gtin: string | null;
  name: string;
  description: string | null;
  unitOfMeasurement: string;
  unitSize?: number | string | null | undefined;
  isActive: boolean;
  itemTypeId: string | null;
  itemType?: { id: ID; slug: string; title: string } | null;
  manufacturer?: { id: ID; name: string; tradeName: string | null } | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
}

export interface PaginatedSupplierItemsOutput {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: SupplierItemOutput[];
}

// ITEM TYPES

export type AttributeFieldType = "string" | "number" | "boolean" | "date" | "enum";

export interface AttributeFieldDefinition {
  label: string;
  type: AttributeFieldType;
  required?: boolean | undefined;
  options?: string[] | undefined;
}

export type AttributesSchema = Record<string, AttributeFieldDefinition>;

export interface CreateItemTypePayload {
  slug: string;
  title: string;
  description?: string | null | undefined;
  attributesSchema?: AttributesSchema | null | undefined;
}

export interface UpdateItemTypePayload {
  slug?: string | undefined;
  title?: string | undefined;
  description?: string | null | undefined;
  attributesSchema?: AttributesSchema | null | undefined;
}

export interface QueryItemTypePayload {
  page?: number | undefined;
  limit?: number | undefined;
  search?: string | undefined;
  includeDeleted?: boolean | undefined;
  sortBy?: "title" | "slug" | "createdAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export interface ItemTypeOutput {
  id: ID;
  slug: string;
  title: string;
  description: string | null;
  attributesSchema: AttributesSchema | null;
  isDeleted: boolean;
  deletedAt: IsoTimestamp | null;
  createdByUserId?: string | null;
  updatedByUserId?: string | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
  _count?: { items: number };
}

export interface PaginatedItemTypesOutput {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: ItemTypeOutput[];
}

// ITEMS

export interface CreateItemPayload {
  identifier: string;
  gtin?: string | null | undefined;
  name: string;
  description?: string | null | undefined;
  itemTypeId?: string | null | undefined;
  unitOfMeasurement: string;
  unitSize?: number | null | undefined;
  isActive?: boolean | undefined;
  attributes?: Record<string, unknown> | null | undefined;
  manufacturerId?: string | null | undefined;
  supplierId?: string | null | undefined;
}

export interface UpdateItemPayload {
  identifier?: string | undefined;
  gtin?: string | null | undefined;
  name?: string | undefined;
  description?: string | null | undefined;
  itemTypeId?: string | null | undefined;
  unitOfMeasurement?: string | undefined;
  unitSize?: number | null | undefined;
  isActive?: boolean | undefined;
  attributes?: Record<string, unknown> | null | undefined;
  manufacturerId?: string | null | undefined;
  supplierId?: string | null | undefined;
}

export interface UpdateItemAttributesPayload {
  attributes: Record<string, unknown> | null;
}

export interface QueryItemPayload {
  page?: number | undefined;
  limit?: number | undefined;
  search?: string | undefined;
  itemTypeId?: string | undefined;
  manufacturerId?: string | undefined;
  supplierId?: string | undefined;
  isActive?: boolean | undefined;
  includeDeleted?: boolean | undefined;
  sortBy?: "name" | "identifier" | "createdAt" | "updatedAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export interface DeepSearchItemPayload {
  page?: number | undefined;
  limit?: number | undefined;
  query?: string | undefined;
  identifier?: string | undefined;
  gtin?: string | undefined;
  name?: string | undefined;
  itemTypeId?: string | undefined;
  manufacturerId?: string | undefined;
  supplierId?: string | undefined;
  unitOfMeasurement?: string | undefined;
  isActive?: boolean | undefined;
  includeDeleted?: boolean | undefined;
  sortBy?: "name" | "identifier" | "createdAt" | "updatedAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export interface ItemOutput {
  id: ID;
  identifier: string;
  gtin: string | null;
  name: string;
  description: string | null;
  itemTypeId: string | null;
  itemType?: { id: ID; slug: string; title: string } | null;
  unitOfMeasurement: string;
  unitSize: number | string | null;
  isActive: boolean;
  attributes: Record<string, unknown> | null;
  manufacturerId: string | null;
  manufacturer?: { id: ID; name: string; tradeName: string | null } | null;
  supplierId: string | null;
  supplier?: { id: ID; name: string; tradeName: string | null } | null;
  version: number;
  isDeleted: boolean;
  deletedAt: IsoTimestamp | null;
  createdByUserId?: string | null;
  updatedByUserId?: string | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
  _count?: {
    batches: number;
    inventory: number;
    movements: number;
    requests: number;
  };
}

export interface PaginatedItemsOutput {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: ItemOutput[];
}

// LOCATIONS

export interface CreateLocationPayload {
  facilityId?: string | undefined;
  code: string;
  name?: string | null | undefined;
  description?: string | null | undefined;
  isActive?: boolean | undefined;
}

export interface UpdateLocationPayload {
  code?: string | undefined;
  name?: string | null | undefined;
  description?: string | null | undefined;
  isActive?: boolean | undefined;
}

export interface QueryLocationPayload {
  page?: number | undefined;
  limit?: number | undefined;
  search?: string | undefined;
  facilityId?: string | undefined;
  isActive?: boolean | undefined;
  includeDeleted?: boolean | undefined;
  sortBy?: "code" | "name" | "createdAt" | "updatedAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export interface DeepSearchLocationPayload {
  page?: number | undefined;
  limit?: number | undefined;
  query?: string | undefined;
  code?: string | undefined;
  name?: string | undefined;
  facilityId?: string | undefined;
  isActive?: boolean | undefined;
  includeDeleted?: boolean | undefined;
  sortBy?: "code" | "name" | "createdAt" | "updatedAt" | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export interface LocationOutput {
  id: ID;
  facilityId: string;
  facility?: { id: ID; name: string } | null;
  code: string;
  name: string | null;
  description: string | null;
  isActive: boolean;
  isDeleted: boolean;
  deletedAt: IsoTimestamp | null;
  deletedByUserId: string | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
  _count?: {
    inventory: number;
    movements: number;
    itemRequests: number;
  };
}

export interface PaginatedLocationsOutput {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: LocationOutput[];
}

// BATCHES

export type BatchStatusType = "OPEN" | "QUARANTINED" | "RELEASED" | "CONSUMED" | "EXPIRED";

export interface CreateBatchPayload {
  itemId: string;
  supplierId?: string | null | undefined;
  manufacturerId?: string | null | undefined;
  batchCode?: string | null | undefined;
  expirationDate?: IsoDateOnly | null | undefined;
  quantityReceived: number;
  quantityAvailable?: number | undefined;
  unitCost?: number | null | undefined;
  status?: "OPEN" | "QUARANTINED" | undefined;
}

export interface UpdateBatchPayload {
  supplierId?: string | null | undefined;
  manufacturerId?: string | null | undefined;
  batchCode?: string | null | undefined;
  expirationDate?: IsoDateOnly | null | undefined;
  unitCost?: number | null | undefined;
}

export interface QuarantineBatchPayload {
  reason: string;
  temperatureRecorded?: number | undefined;
  batchInspectionReportId?: string | undefined;
}

export interface ReleaseBatchPayload {
  reason?: string | undefined;
}

export interface ExpireBatchPayload {
  reason?: string | undefined;
  expirationDate?: IsoDateOnly | undefined;
}

export interface ReceiveBatchPayload {
  quantity: number;
  unitCost?: number | null | undefined;
  notes?: string | undefined;
}

export interface AdjustBatchPayload {
  physicalCountedQty: number;
  reason: string;
  approvedByManagerId?: string | undefined;
}

export interface QueryBatchPayload {
  page?: number | undefined;
  limit?: number | undefined;
  search?: string | undefined;
  itemId?: string | undefined;
  supplierId?: string | undefined;
  manufacturerId?: string | undefined;
  status?: BatchStatusType | undefined;
  expiringBefore?: IsoDateOnly | undefined;
  expiringAfter?: IsoDateOnly | undefined;
  onlyAvailable?: boolean | undefined;
  includeDeleted?: boolean | undefined;
  sortBy?:
    | "expirationDate"
    | "createdAt"
    | "batchCode"
    | "quantityAvailable"
    | "status"
    | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export type QueryAvailableBatchPayload = Omit<
  QueryBatchPayload,
  "onlyAvailable" | "includeDeleted"
>;

export interface DeepSearchBatchPayload {
  page?: number | undefined;
  limit?: number | undefined;
  query?: string | undefined;
  batchCode?: string | undefined;
  itemId?: string | undefined;
  supplierId?: string | undefined;
  manufacturerId?: string | undefined;
  status?: BatchStatusType | undefined;
  expiringBefore?: IsoDateOnly | undefined;
  expiringAfter?: IsoDateOnly | undefined;
  onlyAvailable?: boolean | undefined;
  includeDeleted?: boolean | undefined;
  sortBy?:
    | "expirationDate"
    | "createdAt"
    | "batchCode"
    | "quantityAvailable"
    | "status"
    | undefined;
  sortOrder?: "asc" | "desc" | undefined;
}

export interface BatchOutput {
  id: ID;
  itemId: string;
  item?: { id: ID; identifier: string; name: string; unitOfMeasurement: string } | null;
  supplierId: string | null;
  supplier?: { id: ID; name: string; tradeName: string | null } | null;
  manufacturerId: string | null;
  manufacturer?: { id: ID; name: string; tradeName: string | null } | null;
  batchCode: string | null;
  expirationDate: IsoDateOnly | null;
  quantityReceived: number | string;
  quantityAvailable: number | string;
  unitCost: number | string | null;
  status: BatchStatusType;
  createdByUserId?: string | null;
  updatedByUserId?: string | null;
  isDeleted: boolean;
  deletedAt: IsoTimestamp | null;
  deletedByUserId: string | null;
  createdAt: IsoTimestamp;
  updatedAt: IsoTimestamp;
  _count?: {
    inventory: number;
    movements: number;
    itemRequests: number;
  };
}

export interface PaginatedBatchesOutput {
  total: number;
  page: number;
  limit: number;
  totalPages: number;
  data: BatchOutput[];
}
