import { ChangeDetectionStrategy, Component, DestroyRef, inject, signal } from '@angular/core';
import { FormsModule } from '@angular/forms';
import { Router } from '@angular/router';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AuthService } from '../../core/auth.service';
import { humanError } from '../../core/api.service';

/** Acceso del personal autorizado (coordinadores, epidemiología, administración). */
@Component({
  selector: 'coro-login',
  changeDetection: ChangeDetectionStrategy.OnPush,
  imports: [FormsModule],
  template: `
    <div class="row justify-content-center">
      <div class="col-md-7 col-lg-5">
        <section class="card border-0 rounded-4">
          <div class="card-body p-4 p-lg-5">
            <span class="eyebrow">Consola de centros</span>
            <h1 class="h4 fw-bold">Acceso del personal</h1>
            <p class="small text-secondary">Solo para coordinadores de ambulatorios, epidemiología y administración. Los ciudadanos no necesitan cuenta.</p>
            <form (ngSubmit)="submit()" novalidate>
              <label for="email" class="form-label small fw-semibold">Correo</label>
              <input id="email" name="email" type="email" class="form-control mb-3" autocomplete="username" required
                [ngModel]="email()" (ngModelChange)="email.set($event)" />
              <label for="password" class="form-label small fw-semibold">Contraseña</label>
              <input id="password" name="password" type="password" class="form-control" autocomplete="current-password" required
                [ngModel]="password()" (ngModelChange)="password.set($event)" />
              @if (error(); as e) {
                <div class="alert alert-danger small mt-3 mb-0" role="alert">
                  <strong>{{ e.message }}</strong>
                  @if (e.suggestion) { <div>{{ e.suggestion }}</div> }
                </div>
              }
              <button type="submit" class="btn btn-coro w-100 mt-3" [disabled]="loading() || !email() || !password()">
                {{ loading() ? 'Entrando…' : 'Entrar' }}
              </button>
            </form>
          </div>
        </section>
      </div>
    </div>
  `,
})
export class LoginPage {
  private readonly auth = inject(AuthService);
  private readonly router = inject(Router);
  private readonly destroyRef = inject(DestroyRef);

  protected readonly email = signal('');
  protected readonly password = signal('');
  protected readonly loading = signal(false);
  protected readonly error = signal<{ message: string; suggestion?: string } | null>(null);

  protected submit(): void {
    this.loading.set(true);
    this.error.set(null);
    this.auth
      .login(this.email().trim(), this.password())
      .pipe(takeUntilDestroyed(this.destroyRef))
      .subscribe({
        next: () => {
          this.loading.set(false);
          this.password.set('');
          this.router.navigate(['/gestion']);
        },
        error: (err) => {
          this.loading.set(false);
          this.error.set(humanError(err));
        },
      });
  }
}
