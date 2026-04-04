<?php

namespace App\Http\Requests\Painel;

use Illuminate\Foundation\Http\FormRequest;

class UpdateProdutoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'        => ['sometimes', 'required', 'string', 'max:255'],
            'price'       => ['sometimes', 'required', 'numeric', 'min:0'],
            'description' => ['sometimes', 'nullable', 'string'],
            'images'      => ['sometimes', 'nullable', 'array'],
            'images.*'    => ['string', 'url'],
            'sizes'       => ['sometimes', 'nullable', 'array'],
            'sizes.*'     => ['string', 'max:20'],
            'stock'       => ['sometimes', 'nullable', 'integer', 'min:0'],
            'active'      => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'name.required'   => 'O nome do produto é obrigatório.',
            'name.max'        => 'O nome não pode ter mais de 255 caracteres.',
            'price.required'  => 'O preço do produto é obrigatório.',
            'price.numeric'   => 'O preço deve ser um número.',
            'price.min'       => 'O preço não pode ser negativo.',
            'stock.integer'   => 'O estoque deve ser um número inteiro.',
            'stock.min'       => 'O estoque não pode ser negativo.',
            'images.array'    => 'O campo imagens deve ser um array.',
            'images.*.url'    => 'Cada imagem deve ser uma URL válida.',
        ];
    }
}
