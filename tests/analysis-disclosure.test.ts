import { describe, expect, it } from "vitest";
import { ANALYSIS_DISCLOSURE_VERSION, analysisRightsAccepted } from "@/lib/analysis-disclosure";
import { requireAnalysisAuthor } from "@/lib/platform/analysis";
describe("private manuscript analysis boundaries",()=>{
  it("requires the current disclosure version and affirmative rights declaration",()=>{
    const form=new FormData();
    expect(analysisRightsAccepted(form)).toBe(false);
    form.set("analysisRights","true"); form.set("analysisDisclosureVersion","old");
    expect(analysisRightsAccepted(form)).toBe(false);
    form.set("analysisDisclosureVersion",ANALYSIS_DISCLOSURE_VERSION);
    expect(analysisRightsAccepted(form)).toBe(true);
    form.set("analysisRights","false");
    expect(analysisRightsAccepted(form)).toBe(false);
  });
  it("allows authors only, never staff or affiliates even with author role",()=>{
    expect(()=>requireAnalysisAuthor({roles:["author"]})).not.toThrow();
    expect(()=>requireAnalysisAuthor({roles:["author","seller"]})).toThrow();
    expect(()=>requireAnalysisAuthor({roles:["affiliate"]})).toThrow();
    expect(()=>requireAnalysisAuthor({roles:[]})).toThrow();
  });
});
