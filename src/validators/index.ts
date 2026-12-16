import { z } from 'zod';

// ============================================
// AUTH VALIDATORS
// ============================================

export const loginSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
});

export const registerSchema = z.object({
    email: z.string().email('Invalid email address'),
    password: z.string().min(6, 'Password must be at least 6 characters'),
    name: z.string().min(2, 'Name must be at least 2 characters'),
    tenantName: z.string().min(2, 'Organization name must be at least 2 characters'),
});

// ============================================
// WORKFLOW VALIDATORS
// ============================================

export const createWorkflowSchema = z.object({
    name: z.string().min(1, 'Name is required').max(255),
    templateId: z.string().uuid().optional(),
    config: z.record(z.string(), z.any()).optional(),
});

export const updateWorkflowSchema = z.object({
    name: z.string().min(1).max(255).optional(),
    status: z.enum(['DRAFT', 'ACTIVE', 'PAUSED', 'CANCELLED']).optional(),
    config: z.record(z.string(), z.any()).optional(),
});

// ============================================
// NOTIFICATION VALIDATORS
// ============================================

export const sendNotificationSchema = z.object({
    type: z.enum(['EMAIL', 'SMS', 'WEBHOOK']),
    recipient: z.string().min(1, 'Recipient is required'),
    subject: z.string().optional(),
    content: z.string().min(1, 'Content is required'),
    metadata: z.record(z.string(), z.any()).optional(),
});

// ============================================
// TEMPLATE VALIDATORS
// ============================================

export const createTemplateSchema = z.object({
    name: z.string().min(1, 'Name is required').max(255),
    type: z.enum(['EMAIL', 'SMS', 'WEBHOOK']),
    subject: z.string().optional(),
    content: z.string().min(1, 'Content is required'),
    variables: z.array(z.string()).optional(),
});

// ============================================
// SUBSCRIBER VALIDATORS
// ============================================

export const createSubscriberSchema = z.object({
    email: z.string().email().optional(),
    phone: z.string().optional(),
    name: z.string().optional(),
    timezone: z.string().optional(),
    preferences: z.record(z.string(), z.any()).optional(),
}).refine(
    (data) => data.email || data.phone,
    { message: 'Either email or phone is required' }
);

// ============================================
// WEBHOOK VALIDATORS
// ============================================

export const createWebhookSchema = z.object({
    url: z.string().url('Invalid URL'),
    events: z.array(z.string()).min(1, 'At least one event is required'),
});

// ============================================
// PAGINATION VALIDATORS
// ============================================

export const paginationSchema = z.object({
    page: z.coerce.number().int().positive().default(1),
    limit: z.coerce.number().int().positive().max(100).default(20),
    sort: z.string().optional(),
    order: z.enum(['asc', 'desc']).default('desc'),
});

// Type inference
export type LoginInput = z.infer<typeof loginSchema>;
export type RegisterInput = z.infer<typeof registerSchema>;
export type CreateWorkflowInput = z.infer<typeof createWorkflowSchema>;
export type UpdateWorkflowInput = z.infer<typeof updateWorkflowSchema>;
export type SendNotificationInput = z.infer<typeof sendNotificationSchema>;
export type CreateTemplateInput = z.infer<typeof createTemplateSchema>;
export type CreateSubscriberInput = z.infer<typeof createSubscriberSchema>;
export type CreateWebhookInput = z.infer<typeof createWebhookSchema>;
export type PaginationInput = z.infer<typeof paginationSchema>;