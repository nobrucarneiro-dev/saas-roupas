<?php

namespace App\Http\Requests\Painel;

use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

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
            'sizes'       => ['sometimes', 'nullable', 'array'],
            'sizes.*'     => ['string', 'max:20'],
            'inventory_type' => ['sometimes', 'in:simple,unique,variants'],
            'sku'         => ['sometimes', 'nullable', 'string', 'max:80', Rule::unique('products', 'sku')->where('tenant_id', $this->user()->tenant_id)->ignore($this->route('id'))],
            'barcode'     => ['sometimes', 'nullable', 'string', 'max:80', Rule::unique('products', 'barcode')->where('tenant_id', $this->user()->tenant_id)->ignore($this->route('id'))],
            'category'    => ['sometimes', 'nullable', 'string', 'max:100'],
            'attributes'  => ['sometimes', 'nullable', 'array:gender,material,fit,personalization_options,brand,part_number,vehicle_make,vehicle_model,year_start,year_end,side,product_type,fragrance_family,concentration,volume_ml,target_audience,skin_type,anvisa_registration'],
            'attributes.*' => ['nullable', 'string', 'max:255'],
            'made_to_order' => ['sometimes', 'boolean'],
            'production_days' => ['sometimes', 'nullable', 'integer', 'min:1', 'max:365', 'required_if:made_to_order,true'],
            'variants' => ['required_if:inventory_type,variants', 'sometimes', 'nullable', 'array'],
            'variants.*.size' => ['nullable', 'string', 'max:50'],
            'variants.*.color' => ['nullable', 'string', 'max:80'],
            'variants.*.stock' => ['required_with:variants', 'integer', 'min:0'],
            'stock'       => ['sometimes', 'nullable', 'integer', 'min:0'],
            'active'      => ['sometimes', 'boolean'],
            'images'      => ['sometimes', 'nullable', 'array', 'max:5'],
            'images.*'    => ['string', 'url', 'max:2048'],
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
            'images.*.max'    => 'Cada imagem não pode ter mais de 2 MB.',
            'images.*.url'    => 'Cada imagem deve ter uma URL válida.',
        ];
    }
}
