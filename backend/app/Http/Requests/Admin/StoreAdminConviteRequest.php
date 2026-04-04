<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAdminConviteRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'tenant_id' => ['required', 'uuid', Rule::exists('tenants', 'id')],
            'email'     => ['required', 'email', 'max:255'],
            'role'      => ['required', Rule::in(['tenant_owner', 'tenant_member'])],
        ];
    }

    public function messages(): array
    {
        return [
            'tenant_id.required' => 'O tenant é obrigatório.',
            'tenant_id.exists'   => 'Tenant não encontrado.',
            'email.required'     => 'O e-mail é obrigatório.',
            'email.email'        => 'Informe um e-mail válido.',
            'role.required'      => 'A role é obrigatória.',
            'role.in'            => 'A role deve ser tenant_owner ou tenant_member.',
        ];
    }
}
