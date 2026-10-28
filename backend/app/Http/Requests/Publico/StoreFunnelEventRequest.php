<?php

namespace App\Http\Requests\Publico;

use Illuminate\Foundation\Http\FormRequest;

class StoreFunnelEventRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'event_id' => ['required', 'uuid'],
            'event' => ['required', 'string', 'in:store_view,product_view,add_to_cart,checkout_start,whatsapp_click'],
            'product_id' => ['nullable', 'uuid', 'required_if:event,product_view,add_to_cart,whatsapp_click'],
            'source' => ['nullable', 'string', 'max:50', 'regex:/^[a-zA-Z0-9_.-]+$/'],
            'visitor_id' => ['nullable', 'uuid'],
        ];
    }
}
