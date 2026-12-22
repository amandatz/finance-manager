"use client";

import { useState } from "react";
import { Select } from "@/components/ui/select";
import { DocSection } from "@/components/playground/doc-section";
import { PlaygroundPreview } from "@/components/playground/playground-preview";
import { CodeBlock } from "@/components/playground/code-block";
import { PropsTable } from "@/components/playground/props-table";

export default function SelectPage() {
  const [account, setAccount] = useState("checking");

  return (
    <div className="flex flex-col gap-12 pb-16">
      <div className="flex flex-col gap-3">
        <h1 className="text-3xl font-semibold tracking-tight">Select</h1>
        <p className="max-w-2xl text-muted-foreground">
          A custom popup styled like <span className="text-foreground">DropdownMenu</span>, with{" "}
          <code>combobox</code>/<code>listbox</code>/<code>option</code> semantics instead of a
          menu — keyboard navigation (arrows with loop, typeahead), the active option tracked via{" "}
          <code>aria-activedescendant</code> so focus never leaves the trigger, and no native OS
          picker on any platform, including touch. The API stays compatible with the native{" "}
          <code>&lt;select&gt;</code>/<code>&lt;option&gt;</code> pattern — nothing using it needs
          to change. Need free-text filtering on top of this? That&rsquo;s{" "}
          <span className="text-foreground">Combobox</span>, still on the roadmap.
        </p>
      </div>

      <DocSection title="Preview">
        <PlaygroundPreview>
          <Select value={account} onChange={(e) => setAccount(e.target.value)} className="w-56">
            <option value="checking">Checking</option>
            <option value="savings">Savings</option>
            <option value="credit">Credit card</option>
          </Select>
        </PlaygroundPreview>
        <CodeBlock
          code={`<Select value={account} onChange={(e) => setAccount(e.target.value)}>\n  <option value="checking">Checking</option>\n  <option value="savings">Savings</option>\n  <option value="credit">Credit card</option>\n</Select>`}
        />
      </DocSection>

      <DocSection title="Props">
        <PropsTable
          rows={[
            { name: "children", type: "ReactNode", description: "<option> elements (or a .map() over them), same as the native pattern." },
            { name: "value", type: "string", description: "Selected option's value." },
            { name: "onChange", type: "(event: { target: { value: string } }) => void", description: "Fires with the picked option's value." },
            { name: "disabled", type: "boolean", description: "Disables the trigger; the popup never opens." },
            { name: "id, className, required, aria-invalid, aria-describedby", type: "—", description: "Passed through to the trigger button." },
          ]}
        />
      </DocSection>
    </div>
  );
}
