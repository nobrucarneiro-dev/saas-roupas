<?php

namespace App\Http\Requests\Publico;

use Illuminate\Foundation\Http\FormRequest;

class StorePedidoPublicoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'customer_name'          => ['required', 'string', 'max:255'],
            'customer_phone'         => ['required', 'string', 'max:30'],
            'items'                  => ['required', 'array', 'min:1'],
            'items.*.product_id'     => ['required', 'uuid'],
            'items.*.quantity'       => ['required', 'integer', 'min:1'],
            'items.*.variant_id'     => ['nullable', 'uuid'],
            'items.*.size'           => ['nullable', 'string', 'max:50'],
            'items.*.color'          => ['nullable', 'string', 'max:80'],
            'tracking_source'        => ['nullable', 'string', 'max:50', 'regex:/^[a-zA-Z0-9_.-]+$/'],
        ];
    }

    public function messages(): array
    {
        return [
            'customer_name.required'      => 'O nome do cliente é obrigatório.',
            'customer_name.max'           => 'O nome não pode ter mais de 255 caracteres.',
            'customer_phone.required'     => 'O telefone do cliente é obrigatório.',
            'customer_phone.max'          => 'O telefone não pode ter mais de 30 caracteres.',
            'items.required'              => 'O pedido deve ter ao menos um item.',
            'items.array'                 => 'Os itens devem ser um array.',
            'items.min'                   => 'O pedido deve ter ao menos um item.',
            'items.*.product_id.required' => 'O ID do produto é obrigatório.',
            'items.*.product_id.uuid'     => 'O ID do produto deve ser um UUID válido.',
            'items.*.quantity.required'   => 'A quantidade é obrigatória.',
            'items.*.quantity.integer'    => 'A quantidade deve ser um número inteiro.',
            'items.*.quantity.min'        => 'A quantidade deve ser ao menos 1.',
        ];
    }
}
