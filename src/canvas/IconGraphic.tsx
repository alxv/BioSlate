import { memo, useEffect, useState } from "react";
import { applySvgColorOverrides, extractSvgInner, loadIconSvg } from "../icons/catalog-svg";

interface IconGraphicProps {
  svgPath: string;
  width: number;
  height: number;
  fillOverride?: string;
  strokeOverride?: string;
}

export const IconGraphic = memo(function IconGraphic({ svgPath, width, height, fillOverride, strokeOverride }: IconGraphicProps) {
  const [markup, setMarkup] = useState<string | null>(null);
  const [viewBox, setViewBox] = useState("0 0 64 64");

  useEffect(() => {
    let cancelled = false;
    loadIconSvg(svgPath)
      .then((svg) => {
        if (cancelled) {
          return;
        }
        const colored = applySvgColorOverrides(svg, fillOverride, strokeOverride);
        const extracted = extractSvgInner(colored);
        setViewBox(extracted.viewBox);
        setMarkup(extracted.inner);
      })
      .catch((error: unknown) => {
        console.error(error);
      });
    return () => {
      cancelled = true;
    };
  }, [svgPath, fillOverride, strokeOverride]);

  return (
    <svg width={width} height={height} viewBox={viewBox} overflow="visible">
      {markup ? <g dangerouslySetInnerHTML={{ __html: markup }} /> : <rect width="100%" height="100%" fill="#eef2f1" />}
    </svg>
  );
});

export function IconThumbnail({ svgPath, name }: { svgPath: string; name: string }) {
  const [markup, setMarkup] = useState<string | null>(null);
  const [viewBox, setViewBox] = useState("0 0 64 64");

  useEffect(() => {
    let cancelled = false;
    loadIconSvg(svgPath)
      .then((svg) => {
        if (cancelled) {
          return;
        }
        const extracted = extractSvgInner(svg);
        setViewBox(extracted.viewBox);
        setMarkup(extracted.inner);
      })
      .catch((error: unknown) => {
        console.error(error);
      });
    return () => {
      cancelled = true;
    };
  }, [svgPath]);

  return (
    <svg viewBox={viewBox} className="h-16 w-16" role="img" aria-label={name}>
      {markup ? <g dangerouslySetInnerHTML={{ __html: markup }} /> : null}
    </svg>
  );
}
