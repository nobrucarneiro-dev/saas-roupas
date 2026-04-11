<?php

namespace App\Http\Requests\Painel;

use Illuminate\Foundation\Http\FormRequest;

class StoreProdutoRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'name'        => ['required', 'string', 'max:255'],
            'price'       => ['required', 'numeric', 'min:0'],
            'description' => ['nullable', 'string'],
            'sizes'       => ['nullable', 'array'],
            'sizes.*'     => ['string', 'max:20'],
            'stock'       => ['nullable', 'integer', 'min:0'],
            'active'      => ['nullable', 'boolean'],
            'images'      => ['nullable', 'array', 'max:5'],
            'images.*'    => ['file', 'max:2048', 'mimes:jpg,jpeg,png,webp'],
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
            'images.max'      => 'Máximo de 5 imagens por produto.',
            'images.*.file'   => 'Cada item em imagens deve ser um arquivo válido.',
            'images.*.max'    => 'Cada imagem não pode ter mais de 2 MB.',
            'images.*.mimes'  => 'Formato inválido. Use JPG, JPEG, PNG ou WebP.',
        ];
    }
}
