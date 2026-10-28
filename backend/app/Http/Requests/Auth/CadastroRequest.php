<?php

namespace App\Http\Requests\Auth;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;

class CadastroRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * Normaliza inputs antes da validação:
     * - email: lowercase + trim
     * - loja_slug: slug seguro via Str::slug
     * - instagram: remove @ prefixo + trim
     * - whatsapp: somente dígitos
     */
    protected function prepareForValidation(): void
    {
        $instagram = ltrim(trim($this->instagram ?? ''), '@') ?: null;
        $whatsapp  = preg_replace('/\D/', '', $this->whatsapp ?? '') ?: null;

        $this->merge([
            'email'     => strtolower(trim($this->email ?? '')),
            'loja_slug' => Str::slug($this->loja_slug ?? ''),
            'instagram' => $instagram,
            'whatsapp'  => $whatsapp,
            // Mantém compatibilidade com integrações e clientes anteriores aos
            // perfis de negócio. Novos cadastros podem escolher outro segmento.
            'business_segment' => $this->input('business_segment') ?: 'fashion',
        ]);
    }

    public function rules(): array
    {
        return [
            'name'                  => ['required', 'string', 'max:255'],
            'email'                 => ['required', 'string', 'email', 'max:255', 'unique:users,email'],
            'password'              => ['required', 'string', 'min:8', 'confirmed'],
            'loja_nome'             => ['required', 'string', 'max:255'],
            'loja_slug'             => [
                'required',
                'string',
                'max:255',
                'regex:/^[a-z0-9]+(?:-[a-z0-9]+)*$/',
                'unique:tenants,slug',
            ],
            'whatsapp'              => ['required', 'string', 'max:20'],
            'instagram'            => ['nullable', 'string', 'max:255'],
            'business_segment'     => ['required', 'string', Rule::in(['fashion', 'crafts', 'auto_parts', 'beauty'])],
            'plan'                  => ['required', 'string', Rule::in(['basic'])],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'                 => 'O nome é obrigatório.',
            'email.required'                => 'O e-mail é obrigatório.',
            'email.email'                   => 'Informe um e-mail válido.',
            'email.unique'                  => 'Este e-mail já está cadastrado.',
            'password.required'             => 'A senha é obrigatória.',
            'password.min'                   => 'A senha deve ter pelo menos 8 caracteres.',
            'password.confirmed'            => 'A confirmação de senha não confere.',
            'loja_nome.required'            => 'O nome da loja é obrigatório.',
            'loja_slug.required'            => 'O slug da loja é obrigatório.',
            'loja_slug.regex'               => 'O slug deve conter apenas letras minúsculas, números e hífens.',
            'loja_slug.unique'              => 'Este endereço da loja já está em uso. Tente outro.',
            'whatsapp.required'             => 'O WhatsApp é obrigatório.',
            'plan.in'                       => 'O plano selecionado não está disponível.',
        ];
    }
}
