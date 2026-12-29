import test from 'node:test';
import assert from 'node:assert/strict';
import {copyKeys,languages,translate,resolveLanguage} from '../dist/spanda-i18n.js';
import {studioIds,practiceSeconds} from '../dist/spanda.js';
test('all wellness strings exist in all three languages',()=>{assert.equal(languages.length,3);assert.ok(copyKeys.length>50);for(const k of copyKeys)for(const l of languages)assert.ok(translate(k,l).trim());assert.equal(resolveLanguage('xx'),'en');assert.equal(resolveLanguage('gu'),'gu');assert.notEqual(translate('headline','en'),translate('headline','hi'));});
test('exactly six studios and bounded silent practice duration',()=>{assert.equal(new Set(studioIds).size,6);assert.equal(practiceSeconds(300),300);assert.equal(practiceSeconds(9000),60);assert.equal(practiceSeconds(NaN),60);});
