import { z } from "zod"

import {
  AVAILABILITY,
  CERTIFICATIONS,
  INDUSTRIES,
  LANGUAGES,
  LEGAL_STATUS,
  SOLAR_YEARS,
  TASKS,
  YES_NO,
} from "@/server/copy"
import { cityExists, isResidenceCountry, OTHER_CITY, stateName } from "@/server/geo"
import { normalizePhone } from "@/server/phone"
import {
  PRIOR_PROJECT_LIMIT,
  PRIOR_YEAR_MAX,
  PRIOR_YEAR_MIN,
  summarizePriorWork,
  tenureMonths,
} from "@/server/work-history"

const values = <T extends readonly { value: string }[]>(items: T) =>
  items.map((item) => item.value) as [string, ...string[]]

export const applicationInputSchema = z
  .object({
    firstName: z.string().trim().min(1, "Enter your first name."),
    lastName: z.string().trim().min(1, "Enter your last name."),
    email: z.string().trim().email("Enter a valid email address."),
    phone_country: z.string().min(2),
    phone_national: z.string().trim(),
    phone_has_whatsapp: z.boolean(),
    legalStatus: z.enum(values(LEGAL_STATUS)),
    residenceCountry: z.enum(["US"]),
    residenceStateCode: z.string().min(1, "Choose a state."),
    residenceCity: z.string().min(1, "Choose a city."),
    residenceCityCustom: z.string().trim().optional().default(""),
    travel100: z.enum(values(YES_NO)),
    ownVehicle: z.enum(values(YES_NO)),
    availability: z.enum(values(AVAILABILITY)),
    languages: z.array(z.enum(values(LANGUAGES))).min(1, "Select at least one language."),
    industries: z.array(z.enum(values(INDUSTRIES))).min(1, "Select at least one industry."),
    priorPwf: z.enum(values(YES_NO)),
    priorPwfYears: z.string().trim().optional().default(""),
    priorPwfMonths: z.string().trim().optional().default(""),
    priorPwfProjects: z
      .array(
        z.object({
          name: z.string(),
          year: z.string(),
        }),
      )
      .optional()
      .default([]),
    solarYears: z.enum(values(SOLAR_YEARS)),
    crewLead: z.enum(values(YES_NO)),
    foreman: z.enum(values(YES_NO)),
    certifications: z
      .array(z.enum(values(CERTIFICATIONS)))
      .min(1, "Select at least one certification option."),
    tasks: z.array(z.enum(values(TASKS))).min(1, "Select at least one task."),
    violations: z.enum(values(YES_NO)),
    violationDetails: z.string().trim().optional().default(""),
    prayer: z.enum(values(YES_NO)),
    hourlyRate: z.string().trim().optional().default(""),
  })
  .superRefine((value, ctx) => {
    if (value.priorPwf === "yes") {
      const years = Number(value.priorPwfYears)
      const months = Number(value.priorPwfMonths)
      if (
        !Number.isInteger(years) ||
        !Number.isInteger(months) ||
        years < 0 ||
        years > 40 ||
        months < 0 ||
        months > 11 ||
        tenureMonths(years, months) < 1
      ) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["priorPwfYears"],
          message: "Enter time with the company as years and months. Minimum is 1 month.",
        })
      }

      const named = value.priorPwfProjects.filter((project) => project.name.trim())
      if (named.length === 0) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["priorPwfProjects"],
          message: "Add at least one project name and year.",
        })
      }
      if (value.priorPwfProjects.length > PRIOR_PROJECT_LIMIT) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["priorPwfProjects"],
          message: `List up to ${PRIOR_PROJECT_LIMIT} projects.`,
        })
      }
      for (const [index, project] of value.priorPwfProjects.entries()) {
        if (!project.name.trim()) continue
        if (project.name.trim().length < 2) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["priorPwfProjects", index, "name"],
            message: "Write the project name.",
          })
        }
        const year = Number(project.year)
        if (!Number.isInteger(year) || year < PRIOR_YEAR_MIN || year > PRIOR_YEAR_MAX) {
          ctx.addIssue({
            code: z.ZodIssueCode.custom,
            path: ["priorPwfProjects", index, "year"],
            message: `Enter a year from ${PRIOR_YEAR_MIN} to ${PRIOR_YEAR_MAX}.`,
          })
        }
      }
    }

    if (value.violations === "yes" && value.violationDetails.length < 3) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["violationDetails"],
        message: "Add a brief explanation.",
      })
    }

    if (!isResidenceCountry(value.residenceCountry)) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["residenceStateCode"],
        message: "Choose a state.",
      })
    }

    const state = stateName(value.residenceCountry, value.residenceStateCode)
    if (!state) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["residenceStateCode"],
        message: "That state is not valid for the selected country.",
      })
    }

    if (value.residenceCity === OTHER_CITY) {
      if (value.residenceCityCustom.length < 2) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["residenceCityCustom"],
          message: "Write the city that is missing from the list.",
        })
      }
    } else if (
      !cityExists(value.residenceCountry, value.residenceStateCode, value.residenceCity)
    ) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["residenceCity"],
        message: "Choose a city from the list, or Other.",
      })
    }

    if (!value.phone_national.trim()) {
      ctx.addIssue({
        code: z.ZodIssueCode.custom,
        path: ["phone_national"],
        message: "Enter a phone number.",
      })
      if (value.phone_has_whatsapp) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["phone_has_whatsapp"],
          message: "WhatsApp can only be marked when a number is entered.",
        })
      }
    } else {
      const phone = normalizePhone(value.phone_country, value.phone_national)
      if (!phone.ok) {
        ctx.addIssue({
          code: z.ZodIssueCode.custom,
          path: ["phone_national"],
          message: phone.error,
        })
      }
    }
  })

export type ApplicationInput = z.infer<typeof applicationInputSchema>

function priorHistoryFromInput(input: ApplicationInput) {
  if (input.priorPwf !== "yes") {
    return {
      priorPwfYears: 0,
      priorPwfMonths: 0,
      priorPwfTotalMonths: 0,
      priorPwfProjectCount: 0,
      priorPwfProjects: [] as { name: string; year: number }[],
      priorPwfDetails: "",
    }
  }

  const years = Number(input.priorPwfYears)
  const months = Number(input.priorPwfMonths)
  const projects = input.priorPwfProjects
    .filter((project) => project.name.trim())
    .map((project) => ({
      name: project.name.trim(),
      year: Number(project.year),
    }))

  return {
    priorPwfYears: years,
    priorPwfMonths: months,
    priorPwfTotalMonths: tenureMonths(years, months),
    priorPwfProjectCount: projects.length,
    priorPwfProjects: projects,
    priorPwfDetails: summarizePriorWork(years, months, projects),
  }
}

export function toStoredApplication(input: ApplicationInput) {
  const phone = normalizePhone(input.phone_country, input.phone_national)
  if (!phone.ok) {
    throw new Error(phone.error)
  }

  const customCity = input.residenceCity === OTHER_CITY
  return {
    firstName: input.firstName,
    lastName: input.lastName,
    email: input.email.toLowerCase(),
    phone_country: phone.phone_country,
    phone_e164: phone.phone_e164,
    phone_has_whatsapp: Boolean(input.phone_national.trim()) && input.phone_has_whatsapp,
    legalStatus: input.legalStatus,
    residenceCountry: input.residenceCountry,
    residenceStateCode: input.residenceStateCode,
    residenceStateName: stateName(input.residenceCountry, input.residenceStateCode) ?? "",
    residenceCity: customCity ? input.residenceCityCustom : input.residenceCity,
    residenceCityValidated: !customCity,
    travel100: input.travel100,
    ownVehicle: input.ownVehicle,
    availability: input.availability,
    languages: input.languages,
    industries: input.industries,
    priorPwf: input.priorPwf,
    ...priorHistoryFromInput(input),
    solarYears: input.solarYears,
    crewLead: input.crewLead,
    foreman: input.foreman,
    certifications: input.certifications,
    tasks: input.tasks,
    violations: input.violations,
    violationDetails: input.violations === "yes" ? input.violationDetails : "",
    prayer: input.prayer,
    hourlyRate: input.hourlyRate,
  }
}
