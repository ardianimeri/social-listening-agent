"use client";
import { useActionState, useState } from "react";
import { startSearch, type SearchFormState } from "@/app/actions";
import { KEYWORD_PRESETS } from "@/lib/keyword-presets";

const initialState: SearchFormState = { error: null };

export function SearchForm() {
  const [state, formAction, pending] = useActionState(startSearch, initialState);
  const [keywords, setKeywords] = useState("");

  function addPreset(phrases: string[]) {
    setKeywords((current) => {
      const existing = current.split("\n").map((k) => k.trim()).filter(Boolean);
      return [...new Set([...existing, ...phrases])].join("\n");
    });
  }

  return (
    <form action={formAction} className="space-y-6 rounded-xl border border-slate-200 bg-white p-4 shadow-sm sm:p-6">
      <div className="space-y-2">
        <label htmlFor="keywords" className="block text-sm font-medium">
          Keywords or hashtags
        </label>
        <p className="text-xs text-slate-500">
          One per line. First-person phrases work best, e.g. &quot;we just had a baby&quot; or #newborn.
        </p>
        <textarea
          id="keywords"
          name="keywords"
          rows={6}
          value={keywords}
          onChange={(e) => setKeywords(e.target.value)}
          placeholder={"we just had a baby\n#firsthome"}
          className="w-full rounded-lg border border-slate-300 p-3 font-mono text-base focus:border-rose-500 focus:outline-none sm:text-sm"
        />
      </div>

      <div className="space-y-2">
        <p className="text-sm font-medium">Quick add</p>
        <div className="flex flex-wrap gap-2">
          {KEYWORD_PRESETS.map((preset) => (
            <button
              key={preset.label}
              type="button"
              onClick={() => addPreset(preset.keywords)}
              className="rounded-full border border-slate-300 px-3 py-2 text-sm hover:border-rose-500 hover:text-rose-600 sm:py-1 sm:text-xs"
            >
              + {preset.label}
            </button>
          ))}
        </div>
      </div>

      <fieldset className="space-y-2">
        <legend className="text-sm font-medium">Platforms</legend>
        <label className="flex items-center gap-2 py-1 text-sm">
          <input type="checkbox" name="platforms" value="BLUESKY" defaultChecked className="h-4 w-4" /> Bluesky
        </label>
        <label className="flex items-center gap-2 py-1 text-sm text-slate-400">
          <input type="checkbox" disabled className="h-4 w-4" /> Mastodon (coming soon)
        </label>
      </fieldset>

      {state.error && (
        <p role="alert" className="rounded-lg bg-red-50 p-3 text-sm text-red-700">
          {state.error}
        </p>
      )}

      <button
        type="submit"
        disabled={pending}
        className="w-full rounded-lg bg-rose-600 px-4 py-3 text-sm font-medium text-white hover:bg-rose-700 disabled:opacity-60 sm:py-2.5"
      >
        {pending ? "Searching and analysing… this can take up to a minute" : "Find people"}
      </button>
    </form>
  );
}
