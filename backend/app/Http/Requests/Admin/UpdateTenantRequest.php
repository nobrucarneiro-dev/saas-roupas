<?php

namespace App\Http\Requests\Admin;

use Illuminate\Foundation\Http\FormRequest;

class UpdateTenantRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'      => ['sometimes', 'required', 'string', 'max:255'],
            'whatsapp'  => ['sometimes', 'required', 'string', 'max:20'],
            'instagram' => ['sometimes', 'nullable', 'string', 'max:100'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'     => 'O nome da loja é obrigatório.',
            'whatsapp.required' => 'O número de WhatsApp é obrigatório.',
        ];
    }
}
