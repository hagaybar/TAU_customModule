import { Router } from '@angular/router';
import { TranslateService } from '@ngx-translate/core';
import { AppModule } from './app.module';

// Primo's shell hands its TranslateService to AppModule (Angular 20 template, #135). Older shells
// put it second in `providers`; AppModule falls back to that. This checks which instance ends up
// provided, by reading the NgModule's compiled injector definition.
describe('AppModule TranslateService handover', () => {
  const shellRouter = {} as Router;
  const fromShell = { id: 'from-shell' } as unknown as TranslateService;
  const fromProviders = { id: 'from-providers' } as unknown as TranslateService;
  const providers = [{ provide: 'first', useValue: 1 }, { provide: TranslateService, useValue: fromProviders }];

  function providedTranslateService(mod: unknown): unknown {
    const flat = ((mod as any).ɵinj.providers as any[]).flat(Infinity);
    const entries = flat.filter((p) => p && p.provide === TranslateService);
    return entries[entries.length - 1]?.useValue; // the last provider for a token wins
  }

  it('uses the service the shell passes in', () => {
    const mod = AppModule({ providers, shellRouter, translateService: fromShell });
    expect(providedTranslateService(mod)).toBe(fromShell);
  });

  it('falls back to providers[1] when the shell passes none', () => {
    const mod = AppModule({ providers, shellRouter, translateService: undefined as unknown as TranslateService });
    expect(providedTranslateService(mod)).toBe(fromProviders);
  });

  it('does not throw when the shell passes neither', () => {
    expect(() => AppModule({ providers: [], shellRouter, translateService: undefined as unknown as TranslateService })).not.toThrow();
  });
});
