"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import { TaxonomyTagField } from "@/app/dashboard/taxonomy-tag-field";
import { saveRequirementAction } from "@/app/dashboard/requirements/actions";
import {
  BUDGET_TYPE_OPTIONS,
  budgetAmountHelp,
  budgetAmountLabel,
  toBudgetType,
  type BudgetType,
} from "@/lib/budget";
import { FormErrorBanner } from "@/components/form-error-banner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import type { RequirementWithRelations } from "@/lib/requirements";
import type { FinderTaskDraft } from "@/lib/finder-task-draft";
import {
  isPlatformBoilerplateDescription,
  parseCustomServicesFromDraft,
  parseCustomSkillsFromDraft,
} from "@/lib/finder-task-draft";
import { parseCustomServices, parseCustomSkills } from "@/lib/profile-utils";
import {
  EMPTY_KEYWORD_MAP,
  MAX_TECHNOLOGIES,
  MAX_TOPIC_LENGTH,
  TECHNOLOGY_TOPICS,
} from "@/lib/expertise-topics";
import {
  MAX_SERVICE_TAG_LENGTH,
  MAX_SKILL_TAG_LENGTH,
  MAX_TASK_SERVICES,
  MAX_TASK_SKILLS,
  SERVICE_KEYWORDS,
  SKILL_KEYWORDS,
} from "@/lib/taxonomy-map";
import { useFriendlyActionState } from "@/lib/use-friendly-action-state";
import type {
  RequirementFormState,
  RequirementFormValues,
} from "@/lib/validations/requirement";
import type { Service, Skill } from "@/db/schema";

function firstFieldError(
  fieldErrors: Record<string, string[]> | undefined
): string | undefined {
  if (!fieldErrors) return undefined;
  for (const messages of Object.values(fieldErrors)) {
    if (messages?.[0]) return messages[0];
  }
  return undefined;
}

type Props = {
  requirement?: RequirementWithRelations | null;
  skills: Skill[];
  services: Service[];
  finderDraft?: FinderTaskDraft | null;
  cancelHref?: string;
};

const initialState: RequirementFormState = {};

function initialSkillTags(
  requirement?: RequirementWithRelations | null,
  finderDraft?: FinderTaskDraft | null
): string[] {
  const stored = parseCustomSkills(requirement?.customSkills);
  if (stored.length > 0) return stored;
  if (requirement?.skills.length) {
    return requirement.skills.map((s) => s.skill.name);
  }
  return parseCustomSkillsFromDraft(finderDraft?.customSkills);
}

function initialServiceTags(
  requirement?: RequirementWithRelations | null,
  finderDraft?: FinderTaskDraft | null
): string[] {
  const stored = parseCustomServices(requirement?.customServices);
  if (stored.length > 0) return stored;
  if (requirement?.services.length) {
    return requirement.services.map((s) => s.service.name);
  }
  return parseCustomServicesFromDraft(finderDraft?.customServices);
}

function initialDescription(
  requirement?: RequirementWithRelations | null,
  finderDraft?: FinderTaskDraft | null
): string {
  if (requirement?.description) return requirement.description;
  const draft = finderDraft?.description ?? "";
  if (isPlatformBoilerplateDescription(draft)) return "";
  return draft;
}

function tagFieldKey(name: string, items: string[]) {
  return `${name}:${items.join("\u0001")}`;
}

export function RequirementForm({
  requirement,
  skills,
  services,
  finderDraft,
  cancelHref = "/dashboard/requirements",
}: Props) {
  const [state, formAction, pending] = useFriendlyActionState(
    saveRequirementAction,
    initialState,
    "We couldn't save your task. Please try again."
  );

  // Redirects can resolve as undefined on the Worker runtime — never crash on state.*.
  const safeState: RequirementFormState = state ?? initialState;
  const values: RequirementFormValues | undefined = safeState.values;
  const isDraft = !requirement || requirement.status === "draft";
  const publishIntentRef = useRef<HTMLInputElement>(null);
  const errorBannerRef = useRef<HTMLDivElement>(null);

  const [budgetType, setBudgetType] = useState<BudgetType>(
    toBudgetType(values?.budgetType ?? requirement?.budgetType)
  );
  const [budget, setBudget] = useState(
    values?.budget ?? requirement?.budget ?? ""
  );

  // React resets uncontrolled fields after the action; restore controlled budget too.
  useEffect(() => {
    if (!values) return;
    setBudgetType(toBudgetType(values.budgetType));
    setBudget(values.budget);
  }, [values]);

  const bannerMessage =
    safeState.error ?? firstFieldError(safeState.fieldErrors);

  useEffect(() => {
    if (!bannerMessage) return;
    errorBannerRef.current?.scrollIntoView({
      behavior: "smooth",
      block: "center",
    });
  }, [bannerMessage]);

  const titleDefault =
    values?.title ?? requirement?.title ?? finderDraft?.title ?? "";
  const descriptionDefault =
    values?.description ?? initialDescription(requirement, finderDraft);
  const companyDefault =
    values?.companyName ??
    requirement?.companyName ??
    finderDraft?.companyName ??
    "";
  const industryDefault = values?.industry ?? requirement?.industry ?? "";
  const problemDefault = values?.problem ?? requirement?.problem ?? "";
  const timelineDefault = values?.timeline ?? requirement?.timeline ?? "";
  const locationDefault = values?.location ?? requirement?.location ?? "";
  const remoteOkDefault =
    values?.remoteOk ??
    requirement?.remoteOk ??
    finderDraft?.remoteOk ??
    false;

  const technologyItems =
    values?.technologies ?? parseCustomSkills(requirement?.technologies);
  const skillItems =
    values?.customSkills ?? initialSkillTags(requirement, finderDraft);
  const serviceItems =
    values?.customServices ?? initialServiceTags(requirement, finderDraft);

  return (
    <form action={formAction} className="space-y-8">
      {requirement && (
        <input type="hidden" name="requirementId" value={requirement.id} />
      )}
      {/* Set synchronously on button click — submitter name/value is unreliable here. */}
      <input
        ref={publishIntentRef}
        type="hidden"
        name="publish"
        defaultValue="false"
      />

      {bannerMessage && (
        <div ref={errorBannerRef}>
          <FormErrorBanner message={bannerMessage} />
        </div>
      )}

      <p className="rounded-lg bg-surface px-4 py-3 text-sm text-muted">
        Published tasks appear in the public{" "}
        <Link href="/tasks" className="font-medium text-primary hover:underline">
          tasks directory
        </Link>
        . Your company name is shown on the listing; personal contact details
        are kept private until you choose to connect with an expert.
      </p>

      {finderDraft && (
        <p className="rounded-lg border border-primary/20 bg-primary/5 px-4 py-3 text-sm text-foreground">
          Imported from AI Software Finder. Most of your project brief is already
          filled in — review the title and description, add your company name, then
          publish.
        </p>
      )}

      <section className="space-y-4">
        {requirement && (
          <h3 className="text-sm font-medium text-slate-700">Task details</h3>
        )}

        <div className="space-y-2">
          <Label htmlFor="title">Title *</Label>
          <Input
            id="title"
            name="title"
            required
            minLength={5}
            placeholder="e.g. LLM fine-tuning for customer support chatbot"
            defaultValue={titleDefault}
            key={`title:${titleDefault}`}
          />
          {safeState.fieldErrors?.title && (
            <p className="text-sm text-red-600">
              {safeState.fieldErrors.title[0]}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="description">Description *</Label>
          <p className="text-xs text-muted">
            Tell us what you&apos;re trying to achieve, what you already have, and
            what kind of help you&apos;re looking for. At least 30 characters.
          </p>
          <Textarea
            id="description"
            name="description"
            rows={8}
            required
            minLength={30}
            placeholder="Focus on the actual requirement — not a company or platform overview."
            defaultValue={descriptionDefault}
            key={`description:${descriptionDefault}`}
          />
          {safeState.fieldErrors?.description && (
            <p className="text-sm text-red-600">
              {safeState.fieldErrors.description[0]}
            </p>
          )}
        </div>

        <div className="space-y-2">
          <Label htmlFor="companyName">Company name (shown publicly) *</Label>
          <Input
            id="companyName"
            name="companyName"
            required
            minLength={2}
            placeholder="e.g. Acme Dental Ltd"
            defaultValue={companyDefault}
            key={`companyName:${companyDefault}`}
          />
          {safeState.fieldErrors?.companyName && (
            <p className="text-sm text-red-600">
              {safeState.fieldErrors.companyName[0]}
            </p>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-medium text-slate-700">Budget</h3>

        <fieldset className="space-y-2">
          <legend className="text-sm font-medium text-on-surface">
            How should experts see the price?
          </legend>
          <div className="grid gap-2 sm:grid-cols-2">
            {BUDGET_TYPE_OPTIONS.map((option) => {
              const id = `budgetType-${option.value}`;
              return (
                <label
                  key={option.value}
                  htmlFor={id}
                  className="flex cursor-pointer items-start gap-3 rounded-lg border border-border bg-card p-3 text-sm has-[:checked]:border-primary has-[:checked]:bg-primary/5"
                >
                  <input
                    type="radio"
                    id={id}
                    name="budgetType"
                    value={option.value}
                    checked={budgetType === option.value}
                    onChange={() => setBudgetType(option.value)}
                    className="mt-0.5 h-4 w-4 border-border text-primary focus:ring-primary"
                  />
                  <span>
                    <span className="block font-medium text-on-surface">
                      {option.label}
                    </span>
                    <span className="block text-xs text-muted">
                      {option.description}
                    </span>
                  </span>
                </label>
              );
            })}
          </div>
          {safeState.fieldErrors?.budgetType && (
            <p className="text-sm text-red-600">
              {safeState.fieldErrors.budgetType[0]}
            </p>
          )}
        </fieldset>

        <div className="space-y-2 sm:max-w-sm">
          <Label htmlFor="budget">
            {budgetAmountLabel(budgetType)}
            {budgetType === "fixed" ? " *" : ""}
          </Label>
          <Input
            id="budget"
            name="budget"
            required={budgetType === "fixed"}
            placeholder="e.g. 4000"
            value={budget}
            onChange={(e) => setBudget(e.target.value)}
            aria-describedby="budget-help"
          />
          <p id="budget-help" className="text-xs text-muted">
            {budgetAmountHelp(budgetType)}
          </p>
          {safeState.fieldErrors?.budget && (
            <p className="text-sm text-red-600">
              {safeState.fieldErrors.budget[0]}
            </p>
          )}
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-medium text-slate-700">Practical details</h3>

        <div className="grid gap-4 sm:grid-cols-2">
          <div className="space-y-2">
            <Label htmlFor="industry">Industry</Label>
            <Input
              id="industry"
              name="industry"
              placeholder="e.g. Dental / Healthcare"
              defaultValue={industryDefault}
              key={`industry:${industryDefault}`}
            />
          </div>

          <div className="space-y-2 sm:col-span-2">
            <Label htmlFor="problem">AI problem / use case</Label>
            <Textarea
              id="problem"
              name="problem"
              rows={3}
              placeholder="e.g. High volume of incoming calls, and the team is spending too long on routine booking."
              defaultValue={problemDefault}
              key={`problem:${problemDefault}`}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="timeline">Timeline</Label>
            <Input
              id="timeline"
              name="timeline"
              placeholder="e.g. Pilot in the next 6–8 weeks"
              defaultValue={timelineDefault}
              key={`timeline:${timelineDefault}`}
            />
          </div>

          <div className="space-y-2">
            <Label htmlFor="location">Location</Label>
            <Input
              id="location"
              name="location"
              placeholder="e.g. Remote, or city and country"
              defaultValue={locationDefault}
              key={`location:${locationDefault}`}
            />
          </div>

          <div className="flex items-center gap-2 sm:col-span-2">
            <input
              type="checkbox"
              id="remoteOk"
              name="remoteOk"
              defaultChecked={remoteOkDefault}
              key={`remoteOk:${remoteOkDefault ? "1" : "0"}`}
              className="h-4 w-4 rounded border-border text-primary focus:ring-primary"
            />
            <Label htmlFor="remoteOk" className="font-normal">
              Remote work is acceptable
            </Label>
          </div>
        </div>
      </section>

      <section className="space-y-4">
        <h3 className="text-sm font-medium text-slate-700">Expertise</h3>
        <p className="text-xs text-muted">
          Add at least one skill or kind of help before you publish, so matching
          experts can be notified. Drafts can be saved without this.
        </p>

        <TaxonomyTagField
          key={tagFieldKey("technologies", technologyItems)}
          name="technologies"
          label="Technologies / integrations"
          description="Platforms or systems the work needs to connect with. Optional."
          placeholder="e.g. Twilio, practice management software"
          itemNoun="technology"
          catalog={TECHNOLOGY_TOPICS}
          keywords={EMPTY_KEYWORD_MAP}
          maxItems={MAX_TECHNOLOGIES}
          maxLength={MAX_TOPIC_LENGTH}
          initialItems={technologyItems}
        />

        <TaxonomyTagField
          key={tagFieldKey("customSkills", skillItems)}
          name="customSkills"
          label="What expertise do you need?"
          description="Add skills, technologies or areas of expertise relevant to your task."
          placeholder="e.g. Python, RAG, AI agents"
          itemNoun="skill"
          catalog={skills}
          keywords={SKILL_KEYWORDS}
          maxItems={MAX_TASK_SKILLS}
          maxLength={MAX_SKILL_TAG_LENGTH}
          initialItems={skillItems}
        />
        {safeState.fieldErrors?.customSkills && (
          <p className="text-sm text-red-600">
            {safeState.fieldErrors.customSkills[0]}
          </p>
        )}

        <TaxonomyTagField
          key={tagFieldKey("customServices", serviceItems)}
          name="customServices"
          label="What kind of help are you looking for?"
          description="Describe the service, project or outcome you need help with."
          placeholder="e.g. Build an internal chatbot"
          itemNoun="service"
          catalog={services}
          keywords={SERVICE_KEYWORDS}
          maxItems={MAX_TASK_SERVICES}
          maxLength={MAX_SERVICE_TAG_LENGTH}
          initialItems={serviceItems}
        />
        {safeState.fieldErrors?.customServices && (
          <p className="text-sm text-red-600">
            {safeState.fieldErrors.customServices[0]}
          </p>
        )}
      </section>

      <div className="flex flex-wrap gap-3">
        {isDraft && (
          <>
            <Button
              type="submit"
              disabled={pending}
              onClick={() => {
                if (publishIntentRef.current) {
                  publishIntentRef.current.value = "false";
                }
              }}
            >
              {pending ? "Saving…" : "Save draft"}
            </Button>
            <Button
              type="submit"
              disabled={pending}
              onClick={() => {
                if (publishIntentRef.current) {
                  publishIntentRef.current.value = "true";
                }
              }}
            >
              {pending ? "Publishing…" : "Publish task"}
            </Button>
          </>
        )}
        {!isDraft && (
          <Button
            type="submit"
            disabled={pending}
            onClick={() => {
              if (publishIntentRef.current) {
                publishIntentRef.current.value = "false";
              }
            }}
          >
            {pending ? "Saving…" : "Save changes"}
          </Button>
        )}
        <Button type="button" variant="ghost" asChild>
          <Link href={cancelHref}>Cancel</Link>
        </Button>
      </div>
    </form>
  );
}
