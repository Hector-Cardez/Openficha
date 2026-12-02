export const LEGAL_STATUS = [
  { value: "us_citizen", label: "U.S. Citizen / Ciudadano" },
  { value: "permanent_resident", label: "Permanent Resident / Residencia Permanente" },
  { value: "work_permit", label: "Work Permit / Permiso de Trabajo" },
] as const

export const YES_NO = [
  { value: "yes", label: "Yes / Sí" },
  { value: "no", label: "No / No" },
] as const

export const AVAILABILITY = [
  { value: "immediately", label: "Immediately / Inmediatamente" },
  { value: "two_to_four_weeks", label: "Within 2 to 4 weeks / En 2 a 4 Semanas" },
  { value: "after_one_month", label: "After one month / Después de un mes" },
] as const

export const LANGUAGES = [
  { value: "english", label: "English / Inglés" },
  { value: "spanish", label: "Spanish / Español" },
  { value: "others", label: "Others / Otros" },
] as const

export const INDUSTRIES = [
  {
    value: "pipeline",
    label:
      "Pipeline Work (Oil, Gas, or Water) / Trabajo de Tuberías (Petróleo, Gas o Agua)",
  },
  {
    value: "welding",
    label: "Welding (Stick, TIG, MIG) / Soldadura (Electrodo, TIG, MIG)",
  },
  {
    value: "natural_gas",
    label: "Natural Gas (Oil & Gas) / Gas Natural (Petróleo y Gas)",
  },
  {
    value: "carpentry",
    label:
      "Carpentry & Formwork (Concrete forms, framing, site layout) / Carpintería & Encofrado (Moldes de concreto, estructuras, trazado del sitio)",
  },
  {
    value: "high_voltage",
    label: "High Voltage, Substations / Alta Tensión, Subestaciones",
  },
  {
    value: "heavy_civil",
    label: "Heavy Civil, Earthmoving / Obra Civil Pesada, Movimiento de Tierras",
  },
  { value: "ai_data_centers", label: "AI Data Centers / Centros de data IA" },
  { value: "solar", label: "Solar / Solar" },
] as const

export const SOLAR_YEARS = [
  { value: "none", label: "None / Nada" },
  { value: "less_than_6_months", label: "Less than 6 months / Menos de 6 Meses" },
  { value: "less_than_1_year", label: "Less than 1 year / Menos de un año" },
  { value: "one_to_two", label: "1 - 2 years / 1-2 Años" },
  { value: "three_to_five", label: "3 - 5 years / 3-5 Años" },
  { value: "five_plus", label: "5+ years / más de 5 Años" },
] as const

export const CERTIFICATIONS = [
  { value: "osha_10", label: "OSHA 10 Construction / OSHA 10 Construcción" },
  { value: "osha_30", label: "OSHA 30 / OSHA 30" },
  { value: "nfpa_70e", label: "NFPA 70E / NFPA 70E" },
  { value: "journeyman", label: "Journeyman License / Licencia de Oficial (Journeyman)" },
  { value: "apprentice", label: "Apprentice License / Licencia de Aprendiz" },
  {
    value: "forklift",
    label:
      "Forklift, Heavy Equipment Certification / Certificación de Montacargas y Equipo Pesado",
  },
  { value: "others", label: "Others / Otros" },
] as const

export const TASKS = [
  {
    value: "racking_piling",
    label: "Racking & Piling / Montaje de Estructuras e Hincado de Postes",
  },
  {
    value: "module_install",
    label: "Module & Panel Installation / Instalación de Módulos y Paneles",
  },
  { value: "torquing_qc", label: "Torquing & QC / Torque y Control de Calidad (QC)" },
  {
    value: "stringing_dc",
    label: "Stringing & DC Wiring / Stringing y Cableado de CC (Corriente Continua)",
  },
  {
    value: "termination",
    label: "Termination (Inverters/Transformers) / Terminaciones (Inversores y Transformadores)",
  },
  {
    value: "testing",
    label: "Testing (Megger/IV Curve) / Pruebas de Medición (Megger y Curva I-V)",
  },
  {
    value: "heavy_equipment",
    label:
      "Heavy Equipment Operation (Skid Steer/Lull) / Operación de Equipo Pesado (Skid Steer y Lull)",
  },
] as const

export const COPY = {
  title: "Openficha / Registro profesional",
  welcomeEn:
    "Welcome. We hold high standards and total accountability. If you deliver excellence and 100% honesty, provide your info below. Results matter.",
  welcomeEs:
    "Bienvenido. Mantenemos estándares altos y responsabilidad total. Si cumples con excelencia y honestidad al 100%, ingresa tu información. Los resultados importan.",
  requiredNote: "* Indicates required question / Indica pregunta obligatoria",
  sections: {
    contact: "Contact / Contacto",
    eligibility: "Eligibility & travel / Elegibilidad y viaje",
    skills: "Languages & industries / Idiomas e industrias",
    history: "Work history & solar / Historial y solar",
    safety: "Safety, tasks & availability / Seguridad, tareas y disponibilidad",
  },
  fields: {
    firstName: "First Name / Primer Nombre",
    lastName: "Last Name / Apellido",
    email: "Primary Contact Email Address / Correo Personal",
    phone: "Contact Phone Number / Número de Teléfono",
    whatsapp: "Este número cuenta con WhatsApp",
    legalStatus: "Legal Status / Estado Legal",
    state: "Home State / Estado de Residencia",
    city: "Home City / Ciudad de Residencia",
    cityOther: "City not listed / Ciudad que no aparece",
    travel:
      "Are you willing to travel 100% of the time for projects? / ¿Estás dispuesto a viajar 100% del tiempo para distintos proyectos?",
    vehicle:
      "Do you have your own reliable vehicle to mobilize to job sites? / ¿Tienes auto propio para moverte a los proyectos?",
    availability:
      "When are you available to begin work on a project? / ¿Cuándo estás disponible para empezar en un proyecto?",
    languages: "Languages Spoken / ¿Qué idiomas hablas?",
    industries:
      "Do you have professional experience or certifications in any of the following specialized industries? / ¿Tienes experiencia profesional o certificados en algunas de las siguientes industrias?",
    priorWork:
      "Have you worked for this company before? / ¿Has trabajado para esta empresa antes?",
    priorWorkDetails:
      "If yes, how much time and which projects? / Si tu respuesta fue sí, ¿por cuánto tiempo y en qué proyectos?",
    priorWorkYears: "Years / Años",
    priorWorkMonths: "Months / Meses",
    priorWorkTimeHint:
      "Enter full years and leftover months. Less than one month = 0 years, 1 month. / Años completos y meses restantes. Menos de un mes = 0 años, 1 mes.",
    priorWorkProjectName: "Project name / Nombre del proyecto",
    priorWorkProjectYear: "Year / Año",
    priorWorkAddProject: "Add another project / Agregar otro proyecto",
    priorWorkRemoveProject: "Remove / Quitar",
    solarYears: "Years of Solar Experience? / Años de experiencia en Solar",
    crewLead:
      "Have you been a crew lead of more than 10 people on a solar project / ¿Has liderado alguna cuadrilla de más de 10 personas en un proyecto solar?",
    foreman:
      "Have you ever been a Foreman or Superintendent on a solar project? / ¿Tienes experiencia de Foreman o Superintendente en un proyecto de Solar?",
    certifications:
      "Safety & Trade Certifications / Certificaciones de seguridad y entrenamiento",
    tasks:
      "Which tasks have you mastered and can perform without supervision? / ¿Cuáles objetivos conoces bien y puedes hacer sin supervisión?",
    violations:
      "Have you ever had any workplace safety violations or accidents? / ¿Has tenido alguna vez violaciones de seguridad o accidentes en el lugar de trabajo?",
    violationDetails:
      "If yes, please briefly explain. / Si tu respuesta fue sí, una explicación breve",
    prayer:
      "We begin each day with a prayer to ask God for protection and guidance on the field. Do you have any problem with this practice? / Empezamos cada día con una oración para pedir a Dios que nos proteja y nos guíe en el campo. ¿Tienes algún problema con este ejercicio?",
    hourlyRate: "Desired Hourly Rate? / ¿Pago deseado por Hora?",
  },
  actions: {
    submit: "Submit application / Enviar solicitud",
    submitting: "Sending / Enviando…",
    saveDraft: "Save on this device / Guardar en este dispositivo",
    draftSaved: "Draft saved on this device",
    clearDraft: "Clear draft / Borrar borrador",
  },
  phone: {
    country: "Country code / Código de país",
    national: "Phone number / Número",
    searchCountry: "Search country or code / Buscar país o código",
    invalid: "Enter one valid phone number for the selected country. / Ingresa un número válido para el país seleccionado.",
    tooLong:
      "That number is too long for the selected country. / Ese número es demasiado largo para el país seleccionado.",
    tooShort:
      "That number is too short for the selected country. / Ese número es demasiado corto para el país seleccionado.",
    oneNumber: "Enter only one phone number. / Ingresa un solo número.",
    noExtension: "Do not include an extension in this field. / No incluyas extensión en este campo.",
    changed:
      "The number changed. Confirm again whether this new number has WhatsApp.",
  },
  location: {
    search: "Type to search / Escribe para buscar",
    noResults: "No matches / Sin resultados",
    other: "Other / Otra — not in the list",
    otherHint:
      "We will mark this as an unlisted city so staff can review it. / Quedará como ciudad no validada para revisión.",
    chooseState: "Choose a state first / Elige un estado primero",
  },
  success: {
    title: "Application received / Solicitud recibida",
    body: "Thank you. Your information was received. Keep this reference number. / Gracias. Tu información fue recibida. Conserva este número de referencia.",
  },
} as const
