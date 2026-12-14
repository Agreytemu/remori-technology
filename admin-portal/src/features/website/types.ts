export type ProjectInput = {
  slug: string;
  title: string;
  category: string;
  description: string;
  tags: string[];
  year: string;
  published: boolean;
  sortOrder: number;
};

export type Project = ProjectInput & {
  id: string;
  createdAt?: string;
  updatedAt?: string;
};

export type DocumentInput = {
  slug: string;
  title: string;
  category: string;
  description: string;
  format: "PDF" | "MD";
  sections: string[];
  fileUrl: string | null;
  published: boolean;
  sortOrder: number;
};

export type WebsiteDocument = DocumentInput & {
  id: string;
  createdAt?: string;
  updatedAt?: string;
};
