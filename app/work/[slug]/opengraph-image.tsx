import { ImageResponse } from "next/og";
import { notFound } from "next/navigation";
import { getPortfolioContent } from "@/lib/portfolio";
import { findProject, shorten } from "@/lib/project";

export const alt = "Project title and summary";
export const size = { width: 1200, height: 630 };
export const contentType = "image/png";

const RULE = "#333333";
const MUTED = "#a3a3a3";

function titleSize(length: number) {
  if (length <= 16) return 136;
  return length <= 40 ? 88 : 64;
}

export default async function Image({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const content = await getPortfolioContent();
  if (!content) throw new Error("Project content is unavailable.");
  const project = findProject(content.projects, slug);
  if (!project) notFound();

  const { profile } = content;
  const title = shorten(project.title, 70);

  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          justifyContent: "space-between",
          padding: 56,
          background: "#000000",
          color: "#ffffff",
          fontFamily: "sans-serif",
        }}
      >
        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            alignItems: "center",
            borderBottom: `1px solid ${RULE}`,
            paddingBottom: 20,
            fontSize: 22,
            color: MUTED,
          }}
        >
          <div
            style={{
              display: "flex",
              background: "#ffffff",
              color: "#000000",
              padding: "6px 14px",
              fontWeight: 600,
            }}
          >
            {profile.monogram}
          </div>
          <div style={{ display: "flex" }}>{project.year}</div>
        </div>

        <div style={{ display: "flex", flexDirection: "column", gap: 28 }}>
          <div
            style={{
              display: "flex",
              fontSize: titleSize(title.length),
              fontWeight: 600,
              lineHeight: 1,
              letterSpacing: "-0.04em",
              wordBreak: "break-word",
            }}
          >
            {title}
          </div>
          <div
            style={{
              display: "flex",
              fontSize: 30,
              lineHeight: 1.35,
              color: MUTED,
              maxWidth: 980,
              wordBreak: "break-word",
            }}
          >
            {shorten(project.summary, 150)}
          </div>
        </div>

        <div
          style={{
            display: "flex",
            justifyContent: "space-between",
            borderTop: `1px solid ${RULE}`,
            paddingTop: 20,
            fontSize: 22,
            color: MUTED,
          }}
        >
          <div style={{ display: "flex", color: "#ffffff" }}>{profile.name}</div>
          <div style={{ display: "flex" }}>{profile.role}</div>
        </div>
      </div>
    ),
    size,
  );
}
