import { z } from "zod";
import { BUDGET_TYPES, DEFAULT_BUDGET_TYPE } from "@/lib/budget";
import {
  MAX_TECHNOLOGIES,
  MAX_TOPIC_LENGTH,
} from "@/lib/expertise-topics";
import {
  MAX_SERVICE_TAG_LENGTH,
  MAX_SKILL_TAG_LENGTH,
  MAX_TASK_SERVICES,
  MAX_TASK_SKILLS,
  normalizeFreeTextTags,
} from "@/lib/taxonomy-map";

export const requirementBaseSchema = z.object({
  title: z
    .string()
    .min(5, "Title must be at least 5 characters")
    .max(200),
  description: z
    .string()
    .min(30, "Description must be at least 30 characters")
    .max(10000),
  companyName: z
    .string()
    .trim()
    .min(2, "Company name is required")
    .max(100, "Company name must be 100 characters or fewer"),
  budgetType: z.enum(BUDGET_TYPES).default(DEFAULT_BUDGET_TYPE),
  budget: z.string().trim().max(100).optional(),
  location: z.string().max(100).optional(),
  remoteOk: z.coerce.boolean().default(false),
  industry: z.string().trim().max(80).optional(),
  problem: z.string().trim().max(500).optional(),
  timeline: z.string().trim().max(120).optional(),
  technologies: z
    .array(z.string())
    .default([])
    .transform((values) =>
      normalizeFreeTextTags(values, MAX_TECHNOLOGIES, MAX_TOPIC_LENGTH)
    ),
  customSkills: z
    .array(z.string())
    .default([])
    .transform((values) =>
      normalizeFreeTextTags(values, MAX_TASK_SKILLS, MAX_SKILL_TAG_LENGTH)
    ),
  customServices: z
    .array(z.string())
    .default([])
    .transform((values) =>
      normalizeFreeTextTags(values, MAX_TASK_SERVICES, MAX_SERVICE_TAG_LENGTH)
    ),
});

export const requirementSchema = requirementBaseSchema.superRefine(
  (data, ctx) => {
    if (data.budgetType === "fixed" && !data.budget) {
      ctx.addIssue({
        code: "custom",
        path: ["budget"],
        message: "Enter a budget amount for a fixed budget",
      });
    }
  }
);

export type RequirementFormData = z.infer<typeof requirementSchema>;

export const interestSchema = z.object({
  requirementId: z.coerce.number().int().positive(),
});

export type InterestFormData = z.infer<typeof interestSchema>;

/** Submitted field values echoed back so React's form reset keeps user input. */
export type RequirementFormValues = {
  title: string;
  description: string;
  companyName: string;
  budgetType: string;
  budget: string;
  location: string;
  remoteOk: boolean;
  industry: string;
  problem: string;
  timeline: string;
  technologies: string[];
  customSkills: string[];
  customServices: string[];
};

export type RequirementFormState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  values?: RequirementFormValues;
  success?: boolean;
  requirementId?: number;
};

export type InterestFormState = {
  error?: string;
  fieldErrors?: Record<string, string[]>;
  success?: boolean;
};

function parseRemoteOk(formData: FormData): boolean {
  const value = formData.get("remoteOk");
  return value === "on" || value === "true" || value === "1";
}

function formDataString(formData: FormData, key: string): string {
  const value = formData.get(key);
  return typeof value === "string" ? value : "";
}

function formDataStrings(formData: FormData, key: string): string[] {
  return formData
    .getAll(key)
    .filter((value): value is string => typeof value === "string" && value.trim() !== "");
}

/** Snapshot of what the user submitted — used to refill the form after an error. */
export function getRequirementFormValues(
  formData: FormData
): RequirementFormValues {
  return {
    title: formDataString(formData, "title"),
    description: formDataString(formData, "description"),
    companyName: formDataString(formData, "companyName"),
    budgetType: formDataString(formData, "budgetType") || DEFAULT_BUDGET_TYPE,
    budget: formDataString(formData, "budget"),
    location: formDataString(formData, "location"),
    remoteOk: parseRemoteOk(formData),
    industry: formDataString(formData, "industry"),
    problem: formDataString(formData, "problem"),
    timeline: formDataString(formData, "timeline"),
    technologies: formDataStrings(formData, "technologies"),
    customSkills: formDataStrings(formData, "customSkills"),
    customServices: formDataStrings(formData, "customServices"),
  };
}

export function parseRequirementFormData(formData: FormData) {
  return requirementSchema.safeParse({
    title: formData.get("title"),
    description: formData.get("description"),
    companyName: formData.get("companyName"),
    budgetType: formData.get("budgetType") || undefined,
    budget: formData.get("budget") || undefined,
    location: formData.get("location") || undefined,
    remoteOk: parseRemoteOk(formData),
    industry: formData.get("industry") || undefined,
    problem: formData.get("problem") || undefined,
    timeline: formData.get("timeline") || undefined,
    technologies: formData.getAll("technologies"),
    customSkills: formData.getAll("customSkills"),
    customServices: formData.getAll("customServices"),
  });
}
