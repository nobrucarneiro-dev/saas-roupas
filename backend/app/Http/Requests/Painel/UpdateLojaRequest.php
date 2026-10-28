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
            'name'                 => ['sometimes', 'required', 'string', 'max:255'],
            'whatsapp'             => ['sometimes', 'required', 'string', 'max:20'],
            'instagram'            => ['sometimes', 'nullable', 'string', 'max:100'],
            'business_segment'     => ['sometimes', 'required', 'string', 'in:fashion,crafts,auto_parts,beauty'],
            'logo'                 => ['sometimes', 'file', 'max:2048', 'mimes:jpg,jpeg,png,webp'],
            'shipping_origin_cep'  => ['sometimes', 'nullable', 'string', 'size:8', 'regex:/^\d{8}$/'],
            'shipping_pickup_enabled' => ['sometimes', 'boolean'],
            'shipping_pickup_address' => ['sometimes', 'nullable', 'string', 'max:255'],
            'shipping_local_enabled' => ['sometimes', 'boolean'],
            'shipping_local_fee' => ['sometimes', 'numeric', 'min:0', 'max:99999.99'],
            'shipping_arrange_enabled' => ['sometimes', 'boolean'],
            'shipping_national_enabled' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'                => 'O nome da loja é obrigatório.',
            'whatsapp.required'            => 'O número de WhatsApp é obrigatório.',
            'logo.file'                    => 'O logo deve ser um arquivo válido.',
            'logo.max'                     => 'O logo não pode ter mais de 2 MB.',
            'logo.mimes'                   => 'Formato de logo inválido. Use JPG, JPEG, PNG ou WebP.',
            'shipping_origin_cep.size'     => 'O CEP deve ter 8 dígitos.',
            'shipping_origin_cep.regex'    => 'CEP inválido. Use apenas números (8 dígitos).',
        ];
    }
}
