import type { Express } from "express"

import {
  deleteAdminApplication,
  getAdminApplication,
  listAdminApplications,
  patchAdminApplication,
} from "./admin-applications"
import { postApplication } from "./applications"
import { getCities } from "./cities"
import { downloadCsv, downloadXlsx } from "./export"
import { getSheetScript, getSheets, pullSheets, saveBilling, saveSheets, testSheets } from "./sheets"
import { getClientAccount, getClientDesk, postClientLogin, postClientLogout, saveClientDesk } from "./client"
import { postLogin } from "./login"
import { postLogout } from "./logout"
import { getStates } from "./states"

export function registerApi(app: Express) {
  app.post("/api/applications", (req, res, next) => {
    void postApplication(req, res).catch(next)
  })
  app.get("/api/states", getStates)
  app.get("/api/cities", getCities)
  app.post("/api/login", postLogin)
  app.post("/api/logout", postLogout)
  app.get("/api/client-account/:username", getClientAccount)
  app.post("/api/client-login", postClientLogin)
  app.post("/api/client-logout", postClientLogout)
  app.get("/api/client-desk", (req, res, next) => {
    void getClientDesk(req, res).catch(next)
  })
  app.post("/api/client-desk", (req, res, next) => {
    void saveClientDesk(req, res).catch(next)
  })
  app.get("/api/admin-applications", (req, res, next) => {
    void listAdminApplications(req, res).catch(next)
  })
  app.get("/api/admin-applications/:id", (req, res, next) => {
    void getAdminApplication(req, res).catch(next)
  })
  app.patch("/api/admin-applications/:id", (req, res, next) => {
    void patchAdminApplication(req, res).catch(next)
  })
  app.delete("/api/admin-applications/:id", (req, res, next) => {
    void deleteAdminApplication(req, res).catch(next)
  })
  app.get("/api/export.csv", (req, res, next) => {
    void downloadCsv(req, res).catch(next)
  })
  app.get("/api/export.xlsx", (req, res, next) => {
    void downloadXlsx(req, res).catch(next)
  })
  app.get("/api/sheets", (req, res, next) => {
    void getSheets(req, res).catch(next)
  })
  app.post("/api/sheets", (req, res, next) => {
    void saveSheets(req, res).catch(next)
  })
  app.post("/api/billing", (req, res, next) => {
    void saveBilling(req, res).catch(next)
  })
  app.post("/api/sheets-pull", (req, res, next) => {
    void pullSheets(req, res).catch(next)
  })
  app.post("/api/sheets-test", (req, res, next) => {
    void testSheets(req, res).catch(next)
  })
  app.get("/api/sheets-script", (req, res, next) => {
    void getSheetScript(req, res).catch(next)
  })
}
