<?php

namespace App\Http\Requests\Painel;

use Illuminate\Foundation\Http\FormRequest;

class UpdateLojaRequest extends FormRequest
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
            'logo'      => ['sometimes', 'file', 'max:2048', 'mimes:jpg,jpeg,png,webp'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'     => 'O nome da loja é obrigatório.',
            'whatsapp.required' => 'O número de WhatsApp é obrigatório.',
            'logo.file'         => 'O logo deve ser um arquivo válido.',
            'logo.max'          => 'O logo não pode ter mais de 2 MB.',
            'logo.mimes'        => 'Formato de logo inválido. Use JPG, JPEG, PNG ou WebP.',
        ];
    }
}
