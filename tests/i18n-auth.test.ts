import { describe,it,expect } from "vitest";
import { LOCALES,LOCALE_LABELS,parseLocale,formatCurrency } from "@/lib/i18n/locales";
import { authMessages } from "@/lib/i18n/auth";
describe("manual internationalization",()=>{
 it("accepts exactly the five supported locale codes, with Italian fallback",()=>{expect(LOCALES).toEqual(["it","en","fr","es","de"]);for(const l of LOCALES){expect(parseLocale(l)).toBe(l);expect(LOCALE_LABELS[l]).toBeTruthy();}for(const unknown of ["fr-FR","ru","",null,undefined,{}])expect(parseLocale(unknown)).toBe("it");});
 it("provides all authentication messages in every locale",()=>{const keys=Object.keys(authMessages("it"));expect(keys.length).toBeGreaterThan(50);for(const locale of LOCALES){const messages=authMessages(locale);expect(Object.keys(messages)).toEqual(keys);expect(Object.values(messages).every(m=>m.trim().length>0)).toBe(true);}expect(authMessages("en").loginAuthor).toBe("Welcome back, writer.");expect(authMessages("fr").loginStaff).toBe("Votre espace de travail.");expect(authMessages("es").loginAuthor).not.toBe(authMessages("it").loginAuthor);expect(authMessages("de").loginFailed).not.toBe(authMessages("it").loginFailed);});
 it("formats prices without changing the amount or currency",()=>{expect(formatCurrency(1234567,"it")).toContain("12.345,67");expect(formatCurrency(1234567,"en")).toContain("12,345.67");expect(formatCurrency(1234567,"fr")).toContain("345,67");});
});
