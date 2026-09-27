/**
 * OpenArabDict
 * Copyright (C) 2025-2026 Amir Czwink (amir130@hotmail.de)
 * 
 * This program is free software: you can redistribute it and/or modify
 * it under the terms of the GNU Affero General Public License as published by
 * the Free Software Foundation, either version 3 of the License, or
 * (at your option) any later version.
 * 
 * This program is distributed in the hope that it will be useful,
 * but WITHOUT ANY WARRANTY; without even the implied warranty of
 * MERCHANTABILITY or FITNESS FOR A PARTICULAR PURPOSE.  See the
 * GNU Affero General Public License for more details.
 * 
 * You should have received a copy of the GNU Affero General Public License
 * along with this program.  If not, see <http://www.gnu.org/licenses/>.
 * */
import { DBBuilder } from "../DBBuilder";
import { OpenArabDictGender, OpenArabDictParentType } from "@aczwink/openarabdict-domain";
import { ArabicText, Conjugator, DialectType } from "@aczwink/openarabicconjugation";
import { TargetAdjectiveNounDerivation } from "@aczwink/openarabicconjugation/dist/DialectConjugator";
import { Gender } from "@aczwink/openarabicconjugation/dist/Definitions";
import { GenerateAllPossibleTextsFromDerivation } from "../shared";
import { WordDefinitionValidator } from "../validation/WordDefinitionValidator";
import { DialectTree } from "@aczwink/openarabdict-openarabicconjugation-bridge";

function SupportsModernStandardArabic(validator: WordDefinitionValidator): boolean
{
    for (const sense of validator.senses)
    {
        for (const unit of sense.lexicalUnits)
        {
            for (const entry of unit.translations)
            {
                const type = DialectTree.MapIdToType(entry.dialectId);
                if(type === DialectType.ModernStandardArabic)
                    return true;
            }
        }
    }
    return false;
}

export function ValidateText(builder: DBBuilder, validator: WordDefinitionValidator)
{
    if(SupportsModernStandardArabic(validator))
    {
        for (const parent of validator.parents)
        {
            const generated = GenerateAllPossibleTextsFromDerivation(parent, builder, DialectType.ModernStandardArabic);
            if(generated !== undefined)
                validator.ValidateAnyOf("text", generated);
        }
    }
    

    switch(validator.sourceTreeTrace?.type)
    {
        case "word":
        {
            for (const parent of validator.parents)
            {
                const parentWord = builder.GetLexeme(parent.id);
                const reconstructed = ArabicText.ReconstructFullyVocalizedWord(parentWord.text);

                let generated;
                switch(parent.type)
                {
                    case OpenArabDictParentType.Nisba:
                    {
                        const gender = ("gender" in parentWord) ? parentWord.gender : OpenArabDictGender.Male;

                        const conjugator = new Conjugator();
                        const noun = conjugator.DeriveSoundAdjectiveOrNoun(reconstructed, (gender === OpenArabDictGender.Male) ? Gender.Male : Gender.Female, TargetAdjectiveNounDerivation.DeriveNisbaSameGender, DialectType.ModernStandardArabic);
                        generated = [noun];
                    }
                    break;
                }

                if(generated !== undefined)
                    validator.ValidateAnyOf("text", generated);
            }
        }
        break;
    }
}