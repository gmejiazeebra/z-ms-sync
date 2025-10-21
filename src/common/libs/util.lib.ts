import {Like} from 'typeorm';
import { Injectable, Logger } from '@nestjs/common';
import {v4 as uuidv4} from 'uuid';
import {format, toDate} from 'date-fns-tz';
import * as process from 'process';
import axios from 'axios';


export class UtilLib {
    timeZone = ''

    constructor() {
        this.timeZone = process.env.WS_COMPANY_NAME_DEFAULT
    }

    whereBuilder({whereModel, codes}) {
        const model = {};
        if (whereModel) {
            for (const k of Object.keys(whereModel)) {
                const v = whereModel[k];
                if (v !== 'null') {
                    if (codes.includes(k) && v) {
                        model[k] = v
                    } else {
                        model[k] = Like('%' + v + '%');
                    }
                }
            }
        }
        return model;
    }

    filterBuilder(model: any) {
        const {page, limit} = model.filters
        delete model.filters.page
        delete model.filters.limit
        console.log({page, limit}, 'limit')
        return {whereModel: model.filters, take: limit, skip: (page - 1) * limit, idCompany: model.idCompany}
    }

    resultTransformer(result: any) {
        return {rows: result?.length > 0 ? result[0] : [], count: result?.length > 1 ? result[1] : 0}
    }

    getUuid() {
        return uuidv4()
    }

    getNowStringDate() {
        return format(new Date(), 'yyyy-MM-dd HH:mm:ss', {timeZone: this.timeZone});
    }

    getNowDate(): Date {
        return toDate(new Date(), {timeZone: this.timeZone});
    }

    formatPhone(phoneNumber: string): string {
        // Verifica si el número empieza con '0' y lo elimina
        if (phoneNumber.startsWith('0')) {
            phoneNumber = phoneNumber.substring(1);
        }
        const countryCode = '593';
        return `${countryCode}${phoneNumber}`;
    }

    transformBaseAtMime(b64: string): string {
        var signatures = {
            JVBERi0: "application/pdf",
            R0lGODdh: "image/gif",
            R0lGODlh: "image/gif",
            iVBORw0KGgo: "image/png",
            "/9j/": "image/jpg"
        };
        for (var s in signatures) {
            if (b64.indexOf(s) === 0) {
                return signatures[s];
            }
        }
    }

    postRequest({url, route, body, token}) {
        return new Promise((resolve, reject) => {
            let config = {
                headers: {}
            }
            if (token) {
                config.headers = {
                    Authorization: `Bearer ${token}`
                }
            }
            axios.request({
                url: `${url}${route}`,
                data: body,
                method: 'POST',
                headers: config.headers
            }).then((data: any) => {
                resolve(data?.data)
            }).catch((err) => {
                console.log(err, 'MI')
                reject(err)
            })
        })
    }

}
