<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class StoreTenantRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'        => ['required', 'string', 'max:255'],
            'slug'        => ['required', 'string', 'max:100', 'unique:tenants,slug', 'regex:/^[a-z0-9\-]+$/'],
            'whatsapp'    => ['required', 'string', 'max:20'],
            'instagram'   => ['nullable', 'string', 'max:100'],
            'owner_email' => ['required', 'email', 'max:255', 'unique:users,email'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'        => 'O nome da loja é obrigatório.',
            'slug.required'        => 'O slug é obrigatório.',
            'slug.unique'          => 'Este slug já está em uso.',
            'slug.regex'           => 'O slug deve conter apenas letras minúsculas, números e hífens.',
            'whatsapp.required'    => 'O número de WhatsApp é obrigatório.',
            'owner_email.required' => 'O e-mail do proprietário é obrigatório.',
            'owner_email.email'    => 'Informe um e-mail válido.',
            'owner_email.unique'   => 'Este e-mail já possui uma conta na plataforma.',
        ];
    }
}
