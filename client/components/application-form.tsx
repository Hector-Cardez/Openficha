import { useEffect, useMemo, useState } from "react"
import { useNavigate } from "react-router-dom"

import { ResidenceFields } from "@/components/residence-fields"
import { InternationalPhoneField } from "@/components/phone-field"
import { CheckboxChoices, RadioChoices } from "@/components/choice-list"
import { Field, FormSection } from "@/components/form-section"
import { PriorWorkHistory, type PriorProjectInput } from "@/components/prior-work-history"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Textarea } from "@/components/ui/textarea"
import {
  AVAILABILITY,
  CERTIFICATIONS,
  COPY,
  INDUSTRIES,
  LANGUAGES,
  LEGAL_STATUS,
  SOLAR_YEARS,
  TASKS,
  YES_NO,
} from "@/server/copy"
import { formatNational, normalizePhone, phoneTypingError } from "@/server/phone"
import { applicationInputSchema } from "@/server/validate"

const DRAFT_KEY = "openficha-draft"

export type FormValues = {
  firstName: string
  lastName: string
  email: string
  phone_country: string
  phone_national: string
  phone_has_whatsapp: boolean
  legalStatus: string
  residenceCountry: string
  residenceStateCode: string
  residenceCity: string
  residenceCityCustom: string
  travel100: string
  ownVehicle: string
  availability: string
  languages: string[]
  industries: string[]
  priorWork: string
  priorWorkYears: string
  priorWorkMonths: string
  priorWorkProjects: PriorProjectInput[]
  solarYears: string
  crewLead: string
  foreman: string
  certifications: string[]
  tasks: string[]
  violations: string
  violationDetails: string
  prayer: string
  hourlyRate: string
}

const empty: FormValues = {
  firstName: "",
  lastName: "",
  email: "",
  phone_country: "US",
  phone_national: "",
  phone_has_whatsapp: false,
  legalStatus: "",
  residenceCountry: "",
  residenceStateCode: "",
  residenceCity: "",
  residenceCityCustom: "",
  travel100: "",
  ownVehicle: "",
  availability: "",
  languages: [],
  industries: [],
  priorWork: "",
  priorWorkYears: "",
  priorWorkMonths: "",
  priorWorkProjects: [{ name: "", year: "" }],
  solarYears: "",
  crewLead: "",
  foreman: "",
  certifications: [],
  tasks: [],
  violations: "",
  violationDetails: "",
  prayer: "",
  hourlyRate: "",
}

type Errors = Partial<Record<keyof FormValues | "form", string>>

export function ApplicationForm({ clientUsername = "" }: { clientUsername?: string }) {
  const navigate = useNavigate()
  const draftKey = clientUsername ? `openficha-draft-${clientUsername}` : DRAFT_KEY
  const [values, setValues] = useState<FormValues>(empty)
  const [errors, setErrors] = useState<Errors>({})
  const [confirmWhatsapp, setConfirmWhatsapp] = useState(false)
  const [submitting, setSubmitting] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [draftNote, setDraftNote] = useState("")

  useEffect(() => {
    const timer = window.setTimeout(() => {
      try {
        const raw = localStorage.getItem(draftKey)
        if (raw) {
          const draft = { ...empty, ...JSON.parse(raw) } as FormValues
          draft.phone_national = formatNational(draft.phone_country, draft.phone_national)
          if (!Array.isArray(draft.priorWorkProjects) || draft.priorWorkProjects.length === 0) {
            draft.priorWorkProjects = [{ name: "", year: "" }]
          }
          setValues(draft)
        }
      } catch {
        /* ignore broken drafts */
      }
    }, 0)
    return () => window.clearTimeout(timer)
  }, [])

  useEffect(() => {
    function warn(event: BeforeUnloadEvent) {
      if (dirty && !submitting) {
        event.preventDefault()
        event.returnValue = ""
      }
    }
    window.addEventListener("beforeunload", warn)
    return () => window.removeEventListener("beforeunload", warn)
  }, [dirty, submitting])

  function update<K extends keyof FormValues>(key: K, value: FormValues[K]) {
    setDirty(true)
    setDraftNote("")
    setValues((current) => ({ ...current, [key]: value }))
    setErrors((current) => {
      const next = { ...current }
      delete next[key]
      delete next.form
      return next
    })
  }

  function setPhone(national: string) {
    setValues((current) => {
      const changed =
        current.phone_national.trim().length > 0 &&
        current.phone_national !== national
      if (changed && current.phone_has_whatsapp) {
        setConfirmWhatsapp(true)
        return { ...current, phone_national: national, phone_has_whatsapp: false }
      }
      if (!national.trim()) {
        setConfirmWhatsapp(false)
        return { ...current, phone_national: national, phone_has_whatsapp: false }
      }
      return { ...current, phone_national: national }
    })
    setDirty(true)
    setErrors((current) => {
      const next = { ...current }
      delete next.phone_national
      return next
    })
  }

  const progress = useMemo(() => {
    const checks = [
      values.firstName,
      values.lastName,
      values.email,
      normalizePhone(values.phone_country, values.phone_national).ok,
      values.legalStatus,
      values.residenceStateCode,
      values.residenceCity,
      values.travel100,
      values.ownVehicle,
      values.availability,
      values.languages.length,
      values.industries.length,
      values.priorWork === "no" ||
        (values.priorWork === "yes" &&
          Number(values.priorWorkYears) * 12 + Number(values.priorWorkMonths) >= 1 &&
          values.priorWorkProjects.some((project) => project.name.trim() && project.year.trim())),
      values.solarYears,
      values.crewLead,
      values.foreman,
      values.certifications.length,
      values.tasks.length,
      values.violations,
      values.prayer,
    ]
    const done = checks.filter(Boolean).length
    return Math.round((done / checks.length) * 100)
  }, [values])

  function saveDraft() {
    localStorage.setItem(draftKey, JSON.stringify(values))
    setDraftNote(COPY.actions.draftSaved)
    setDirty(false)
  }

  async function submit() {
    setSubmitting(true)
    setErrors({})
    const parsed = applicationInputSchema.safeParse(values)
    if (!parsed.success) {
      const next: Errors = {}
      for (const issue of parsed.error.issues) {
        const key = (issue.path[0] as keyof FormValues | undefined) ?? "form"
        if (!next[key]) next[key] = issue.message
      }
      setErrors(next)
      setSubmitting(false)
      const first = document.querySelector("[role=alert]")
      first?.scrollIntoView({ behavior: "smooth", block: "center" })
      return
    }

    const response = await fetch("/api/applications", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(clientUsername ? { ...parsed.data, client: clientUsername } : parsed.data),
    })
    const data = (await response.json()) as {
      reference?: string
      error?: string
      fieldErrors?: Record<string, string>
    }

    if (!response.ok) {
      setErrors({
        form: data.error ?? "Could not send the application.",
        ...(data.fieldErrors as Errors),
      })
      setSubmitting(false)
      return
    }

    localStorage.removeItem(draftKey)
    setDirty(false)
    const ref = encodeURIComponent(data.reference ?? "")
    const back = clientUsername ? `&client=${encodeURIComponent(clientUsername)}` : ""
    navigate(`/gracias?ref=${ref}${back}`)
  }

  return (
    <div className="space-y-5">
      <div className="app-card px-5 py-4 sm:px-7">
        <p className="text-sm text-required">{COPY.requiredNote}</p>
        <div className="mt-3 h-2 overflow-hidden rounded-full bg-cream">
          <div className="h-full bg-gold transition-all" style={{ width: `${progress}%` }} />
        </div>
        <p className="mt-2 text-xs text-ink/60">{progress}% complete / completo</p>
      </div>

      <FormSection title={COPY.sections.contact}>
        <div className="grid gap-5 sm:grid-cols-2">
          <Field label={COPY.fields.firstName} htmlFor="firstName" required error={errors.firstName}>
            <Input
              id="firstName"
              autoComplete="given-name"
              value={values.firstName}
              className="h-11 bg-white"
              onChange={(event) => update("firstName", event.target.value)}
            />
          </Field>
          <Field label={COPY.fields.lastName} htmlFor="lastName" required error={errors.lastName}>
            <Input
              id="lastName"
              autoComplete="family-name"
              value={values.lastName}
              className="h-11 bg-white"
              onChange={(event) => update("lastName", event.target.value)}
            />
          </Field>
        </div>
        <Field label={COPY.fields.email} htmlFor="email" required error={errors.email}>
          <Input
            id="email"
            type="email"
            autoComplete="email"
            value={values.email}
            className="h-11 bg-white"
            onChange={(event) => update("email", event.target.value)}
          />
        </Field>
        <Field
          label={COPY.fields.phone}
          required
          error={
            errors.phone_national ||
            phoneTypingError(values.phone_country, values.phone_national) ||
            undefined
          }
        >
          <InternationalPhoneField
            country={values.phone_country}
            national={values.phone_national}
            hasWhatsapp={values.phone_has_whatsapp}
            confirmWhatsapp={confirmWhatsapp}
            error={errors.phone_has_whatsapp}
            onCountryChange={(country) => update("phone_country", country)}
            onNationalChange={setPhone}
            onWhatsappChange={(checked) => {
              setConfirmWhatsapp(false)
              update("phone_has_whatsapp", checked)
            }}
          />
        </Field>
      </FormSection>

      <FormSection title={COPY.sections.eligibility}>
        <Field label={COPY.fields.legalStatus} required error={errors.legalStatus}>
          <RadioChoices
            name="legalStatus"
            value={values.legalStatus}
            options={LEGAL_STATUS}
            invalid={Boolean(errors.legalStatus)}
            onChange={(value) => update("legalStatus", value)}
          />
        </Field>
        <ResidenceFields
          country={values.residenceCountry}
          state={values.residenceStateCode}
          city={values.residenceCity}
          cityCustom={values.residenceCityCustom}
          errors={{
            state: errors.residenceStateCode,
            city: errors.residenceCity,
            cityCustom: errors.residenceCityCustom,
          }}
          onState={(country, state) => {
            setValues((current) => ({
              ...current,
              residenceCountry: country,
              residenceStateCode: state,
              residenceCity: "",
              residenceCityCustom: "",
            }))
            setDirty(true)
          }}
          onCity={(value) => update("residenceCity", value)}
          onCityCustom={(value) => update("residenceCityCustom", value)}
        />
        <Field label={COPY.fields.travel} required error={errors.travel100}>
          <RadioChoices
            name="travel100"
            value={values.travel100}
            options={YES_NO}
            onChange={(value) => update("travel100", value)}
          />
        </Field>
        <Field label={COPY.fields.vehicle} required error={errors.ownVehicle}>
          <RadioChoices
            name="ownVehicle"
            value={values.ownVehicle}
            options={YES_NO}
            onChange={(value) => update("ownVehicle", value)}
          />
        </Field>
        <Field label={COPY.fields.availability} required error={errors.availability}>
          <RadioChoices
            name="availability"
            value={values.availability}
            options={AVAILABILITY}
            onChange={(value) => update("availability", value)}
          />
        </Field>
      </FormSection>

      <FormSection title={COPY.sections.skills}>
        <Field label={COPY.fields.languages} required error={errors.languages}>
          <CheckboxChoices
            values={values.languages}
            options={LANGUAGES}
            onChange={(value) => update("languages", value)}
          />
        </Field>
        <Field label={COPY.fields.industries} required error={errors.industries}>
          <CheckboxChoices
            values={values.industries}
            options={INDUSTRIES}
            onChange={(value) => update("industries", value)}
          />
        </Field>
      </FormSection>

      <FormSection title={COPY.sections.history}>
        <Field label={COPY.fields.priorWork} required error={errors.priorWork}>
          <RadioChoices
            name="priorWork"
            value={values.priorWork}
            options={YES_NO}
            onChange={(value) => {
              setDirty(true)
              setValues((current) => ({
                ...current,
                priorWork: value,
                priorWorkYears: value === "yes" ? current.priorWorkYears : "",
                priorWorkMonths: value === "yes" ? current.priorWorkMonths : "",
                priorWorkProjects:
                  value === "yes"
                    ? current.priorWorkProjects.length
                      ? current.priorWorkProjects
                      : [{ name: "", year: "" }]
                    : [{ name: "", year: "" }],
              }))
              setErrors((current) => {
                const next = { ...current }
                delete next.priorWork
                delete next.priorWorkYears
                delete next.priorWorkProjects
                return next
              })
            }}
          />
        </Field>
        {values.priorWork === "yes" ? (
          <PriorWorkHistory
            years={values.priorWorkYears}
            months={values.priorWorkMonths}
            projects={values.priorWorkProjects}
            errors={{
              time: errors.priorWorkYears,
              projects: errors.priorWorkProjects,
            }}
            onYears={(value) => update("priorWorkYears", value)}
            onMonths={(value) => update("priorWorkMonths", value)}
            onProjects={(value) => update("priorWorkProjects", value)}
          />
        ) : null}
        <Field label={COPY.fields.solarYears} required error={errors.solarYears}>
          <RadioChoices
            name="solarYears"
            value={values.solarYears}
            options={SOLAR_YEARS}
            onChange={(value) => update("solarYears", value)}
          />
        </Field>
        <Field label={COPY.fields.crewLead} required error={errors.crewLead}>
          <RadioChoices
            name="crewLead"
            value={values.crewLead}
            options={YES_NO}
            onChange={(value) => update("crewLead", value)}
          />
        </Field>
        <Field label={COPY.fields.foreman} required error={errors.foreman}>
          <RadioChoices
            name="foreman"
            value={values.foreman}
            options={YES_NO}
            onChange={(value) => update("foreman", value)}
          />
        </Field>
      </FormSection>

      <FormSection title={COPY.sections.safety}>
        <Field label={COPY.fields.certifications} required error={errors.certifications}>
          <CheckboxChoices
            values={values.certifications}
            options={CERTIFICATIONS}
            onChange={(value) => update("certifications", value)}
          />
        </Field>
        <Field label={COPY.fields.tasks} required error={errors.tasks}>
          <CheckboxChoices
            values={values.tasks}
            options={TASKS}
            onChange={(value) => update("tasks", value)}
          />
        </Field>
        <Field label={COPY.fields.violations} required error={errors.violations}>
          <RadioChoices
            name="violations"
            value={values.violations}
            options={YES_NO}
            onChange={(value) => update("violations", value)}
          />
        </Field>
        {values.violations === "yes" ? (
          <Field
            label={COPY.fields.violationDetails}
            htmlFor="violationDetails"
            required
            error={errors.violationDetails}
          >
            <Textarea
              id="violationDetails"
              value={values.violationDetails}
              className="min-h-24 bg-white"
              onChange={(event) => update("violationDetails", event.target.value)}
            />
          </Field>
        ) : null}
        <Field label={COPY.fields.prayer} required error={errors.prayer}>
          <RadioChoices
            name="prayer"
            value={values.prayer}
            options={YES_NO}
            onChange={(value) => update("prayer", value)}
          />
        </Field>
        <Field label={COPY.fields.hourlyRate} htmlFor="hourlyRate">
          <Input
            id="hourlyRate"
            inputMode="decimal"
            placeholder="$"
            value={values.hourlyRate}
            className="h-11 bg-white"
            onChange={(event) => update("hourlyRate", event.target.value)}
          />
        </Field>
      </FormSection>

      {errors.form ? (
        <p className="app-card px-5 py-3 text-sm text-required" role="alert">
          {errors.form}
        </p>
      ) : null}

      <div className="app-card sticky bottom-3 flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex flex-wrap gap-2">
          <Button type="button" variant="outline" onClick={saveDraft}>
            {COPY.actions.saveDraft}
          </Button>
          <Button
            type="button"
            variant="ghost"
            onClick={() => {
              localStorage.removeItem(draftKey)
              setValues(empty)
              setDirty(false)
              setDraftNote("")
            }}
          >
            {COPY.actions.clearDraft}
          </Button>
        </div>
        <div className="flex flex-col items-stretch gap-2 sm:items-end">
          {draftNote ? <p className="text-xs text-ink/60">{draftNote}</p> : null}
          <Button type="button" disabled={submitting} onClick={() => void submit()}>
            {submitting ? COPY.actions.submitting : COPY.actions.submit}
          </Button>
        </div>
      </div>
    </div>
  )
}
