import { apiRequest } from "@/lib/api";
import type { DocumentInput, Project, ProjectInput, WebsiteDocument } from "./types";

export async function listAdminProjects(): Promise<Project[]> {
  return apiRequest<Project[]>("/admin/website/projects");
}

export async function createProject(input: ProjectInput): Promise<{ id: string }> {
  return apiRequest<{ id: string }>("/admin/website/projects", { method: "POST", body: input });
}

export async function updateProject(id: string, input: Partial<ProjectInput>): Promise<{ id: string }> {
  return apiRequest<{ id: string }>(`/admin/website/projects/${id}`, { method: "PATCH", body: input });
}

export async function deleteProject(id: string): Promise<void> {
  await apiRequest<void>(`/admin/website/projects/${id}`, { method: "DELETE" });
}

export async function listAdminDocuments(): Promise<WebsiteDocument[]> {
  return apiRequest<WebsiteDocument[]>("/admin/website/documents");
}

export async function createDocument(input: DocumentInput): Promise<{ id: string }> {
  return apiRequest<{ id: string }>("/admin/website/documents", { method: "POST", body: input });
}

export async function updateDocument(id: string, input: Partial<DocumentInput>): Promise<{ id: string }> {
  return apiRequest<{ id: string }>(`/admin/website/documents/${id}`, { method: "PATCH", body: input });
}

export async function deleteDocument(id: string): Promise<void> {
  await apiRequest<void>(`/admin/website/documents/${id}`, { method: "DELETE" });
}
