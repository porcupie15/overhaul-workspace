export const REPLACEMENT_REASONS=["Used customer's spare stock","Reused customer's existing part",'Additional worn or damaged parts found','Parts unavailable','Replacement not required','Partial replacement / work pending','Other'];
export function replacementVariance(p){return p.ordered!=null&&p.ordered!==''&&p.replaced!=null&&p.replaced!==''&&Number(p.ordered)!==Number(p.replaced);}
export function replacementExplanation(p){return [p.replacement_reason,p.replacement_comment].filter(Boolean).join(' — ');}

export const hasReplacementExplanation=p=>!!p.replacement_reason&&(p.replacement_reason!=='Other'||!!String(p.replacement_comment||'').trim());
