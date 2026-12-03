import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { EditorField } from "./OperandField";

describe("EditorField", () => {
  it("associates both help and validation text with the input", () => {
    const markup = renderToStaticMarkup(
      <EditorField label="Token" hint="The token to watch." error="Enter a value">
        {(attributes) => <input {...attributes} />}
      </EditorField>,
    );
    const describedBy = markup.match(/aria-describedby="([^"]+)"/)?.[1].split(" ");
    expect(describedBy).toHaveLength(2);
    expect(markup).toContain(`id="${describedBy?.[0]}"`);
    expect(markup).toContain(`id="${describedBy?.[1]}"`);
    expect(markup).toContain('aria-invalid="true"');
  });
});
