type StrapiCollectionResponse<T> = {
  data?: T[];
  meta?: {
    pagination?: {
      page: number;
      pageSize: number;
      pageCount: number;
      total: number;
    };
  };
};

export type StrapiArticle = {
  id: number;
  documentId: string;
  title: string;
  slug: string;
  excerpt?: string | null;
  body?: string | null;
  publishedAt?: string | null;
  createdAt?: string;
  updatedAt?: string;
};

const strapiUrl = process.env.NEXT_PUBLIC_STRAPI_URL?.trim() || "http://localhost:1337";
const apiToken = process.env.STRAPI_API_TOKEN?.trim();

export function getStrapiBaseUrl() {
  return strapiUrl.replace(/\/+$/, "");
}

async function strapiFetch<T>(path: string, init?: RequestInit): Promise<T> {
  const headers = new Headers(init?.headers);
  headers.set("Content-Type", "application/json");

  if (apiToken) {
    headers.set("Authorization", `Bearer ${apiToken}`);
  }

  const response = await fetch(`${getStrapiBaseUrl()}${path}`, {
    ...init,
    headers,
    next: { revalidate: 60 }
  });

  if (!response.ok) {
    throw new Error(`Strapi request failed with ${response.status} ${response.statusText}`);
  }

  return response.json() as Promise<T>;
}

export async function getArticles() {
  const query = new URLSearchParams({
    "sort[0]": "publishedAt:desc",
    "pagination[pageSize]": "10"
  });

  const response = await strapiFetch<StrapiCollectionResponse<StrapiArticle>>(`/api/articles?${query.toString()}`);
  return response.data ?? [];
}
