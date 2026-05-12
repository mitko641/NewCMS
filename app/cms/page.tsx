import { getArticles, getStrapiBaseUrl } from "@/lib/strapi";

export const metadata = {
  title: "Strapi CMS Preview",
  description: "Simple frontend page that reads content from the local Strapi CMS."
};

export default async function CmsPage() {
  try {
    const articles = await getArticles();

    return (
      <main style={pageStyle}>
        <div style={heroStyle}>
          <span style={eyebrowStyle}>Strapi CMS</span>
          <h1 style={headingStyle}>Frontend connected to your local CMS</h1>
          <p style={copyStyle}>
            This page reads from <code>{getStrapiBaseUrl()}/api/articles</code>. Create or publish articles in
            Strapi and they will appear here automatically.
          </p>
        </div>

        {articles.length === 0 ? (
          <section style={cardStyle}>
            <h2 style={sectionHeadingStyle}>No published articles yet</h2>
            <p style={copyStyle}>
              Open the Strapi admin, create an <strong>Article</strong>, publish it, and enable the public
              <code> find </code> and <code>findOne</code> permissions if you are not using an API token.
            </p>
          </section>
        ) : (
          <section style={listStyle}>
            {articles.map((article) => (
              <article key={article.documentId} style={cardStyle}>
                <p style={metaStyle}>{article.slug}</p>
                <h2 style={sectionHeadingStyle}>{article.title}</h2>
                {article.excerpt ? <p style={copyStyle}>{article.excerpt}</p> : null}
                {article.body ? <div style={bodyStyle} dangerouslySetInnerHTML={{ __html: article.body }} /> : null}
              </article>
            ))}
          </section>
        )}
      </main>
    );
  } catch (error) {
    const message = error instanceof Error ? error.message : "Unknown error";

    return (
      <main style={pageStyle}>
        <section style={cardStyle}>
          <span style={eyebrowStyle}>Strapi CMS</span>
          <h1 style={headingStyle}>Connection not ready yet</h1>
          <p style={copyStyle}>
            The Next app tried to read from <code>{getStrapiBaseUrl()}</code> but could not reach the CMS.
          </p>
          <p style={errorStyle}>{message}</p>
          <p style={copyStyle}>
            Start Strapi with <code>npm run develop</code> inside <code>cms</code>, create your first admin user,
            and then revisit <code>/cms</code>.
          </p>
        </section>
      </main>
    );
  }
}

const pageStyle = {
  minHeight: "100vh",
  padding: "3rem 1.5rem",
  background: "linear-gradient(180deg, #f7f4ec 0%, #ffffff 100%)",
  color: "#1f2937",
  fontFamily: "Georgia, Cambria, 'Times New Roman', Times, serif"
};

const heroStyle = {
  maxWidth: "800px",
  margin: "0 auto 2rem"
};

const eyebrowStyle = {
  display: "inline-block",
  marginBottom: "0.75rem",
  padding: "0.35rem 0.7rem",
  borderRadius: "999px",
  background: "#e9dcc7",
  color: "#5f4b32",
  fontSize: "0.85rem",
  letterSpacing: "0.08em",
  textTransform: "uppercase" as const
};

const headingStyle = {
  margin: "0 0 1rem",
  fontSize: "clamp(2rem, 4vw, 3.5rem)",
  lineHeight: 1.05
};

const copyStyle = {
  fontSize: "1.05rem",
  lineHeight: 1.7,
  maxWidth: "70ch"
};

const listStyle = {
  display: "grid",
  gap: "1.25rem",
  maxWidth: "800px",
  margin: "0 auto"
};

const cardStyle = {
  maxWidth: "800px",
  margin: "0 auto",
  padding: "1.5rem",
  border: "1px solid #eadfcd",
  borderRadius: "20px",
  background: "rgba(255, 255, 255, 0.92)",
  boxShadow: "0 10px 30px rgba(80, 60, 30, 0.08)"
};

const sectionHeadingStyle = {
  margin: "0 0 0.75rem",
  fontSize: "1.6rem"
};

const metaStyle = {
  margin: "0 0 0.5rem",
  color: "#7c6a52",
  fontSize: "0.95rem"
};

const bodyStyle = {
  marginTop: "1rem",
  lineHeight: 1.75
};

const errorStyle = {
  margin: "1rem 0",
  padding: "0.9rem 1rem",
  borderRadius: "12px",
  background: "#fff1f2",
  color: "#9f1239"
};
