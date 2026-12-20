import { useTranslation } from "react-i18next";
import { fillPlaceholders, type LegalBlock, type ParsedLegalDoc } from "@/lib/legalText";

const Blocks = ({ blocks, values }: { blocks: LegalBlock[]; values: Record<string, string> }) => (
  <>
    {blocks.map((b, i) =>
      b.type === "p" ? (
        <p key={i} className="leading-relaxed text-foreground/85">
          {fillPlaceholders(b.text, values)}
        </p>
      ) : (
        <ul key={i} className="list-disc space-y-1.5 ps-5 leading-relaxed text-foreground/85">
          {b.items.map((item, j) => (
            <li key={j}>{fillPlaceholders(item, values)}</li>
          ))}
        </ul>
      ),
    )}
  </>
);

/** Body of a legal document: intro, table of contents and numbered sections. */
const LegalContent = ({
  doc,
  values,
  showContents = true,
}: {
  doc: ParsedLegalDoc;
  values: Record<string, string>;
  showContents?: boolean;
}) => {
  const { t } = useTranslation("legal");

  return (
    <>
      {doc.intro.length > 0 && (
        <div className="space-y-4">
          <Blocks blocks={doc.intro} values={values} />
        </div>
      )}

      {showContents && doc.sections.length > 1 && (
        <nav aria-label={t("contents")} className="my-8 rounded-xl border bg-card p-5">
          <p className="mb-3 text-sm font-semibold">{t("contents")}</p>
          <ol className="list-decimal space-y-1 ps-5 text-sm">
            {doc.sections.map((s) => (
              <li key={s.id}>
                <a href={`#${s.id}`} className="text-primary-ink hover:underline">
                  {s.heading}
                </a>
              </li>
            ))}
          </ol>
        </nav>
      )}

      <div className="mt-8 space-y-8">
        {doc.sections.map((s, i) => (
          <section key={s.id} id={s.id} className="scroll-mt-24 space-y-3">
            <h2 className="text-xl font-semibold">
              {i + 1}. {s.heading}
            </h2>
            <Blocks blocks={s.blocks} values={values} />
          </section>
        ))}
      </div>
    </>
  );
};

export default LegalContent;
