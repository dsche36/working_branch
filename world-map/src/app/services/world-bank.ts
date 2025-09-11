import { Injectable } from '@angular/core';
import { HttpClient } from '@angular/common/http';
import { Observable, map } from 'rxjs';

// This interface defines the 6 properties required by the rubric
export interface CountryInfo {
  name: string;         // Country name
  capital: string;      // Capital city
  region: string;       // Region name
  incomeLevel: string;  // Income level
  iso2Code: string;     // Two-letter ISO code
  lendingType: string;  // Lending type
}

@Injectable({
  providedIn: 'root'
})
export class WorldBankService {
  private base = 'https://api.worldbank.org/v2';

  constructor(private http: HttpClient) {}

  // Accepts a two-letter ISO code and returns the 6 properties
  getCountryByIso2(iso2: string): Observable<CountryInfo | null> {
    const url = `${this.base}/country/${iso2}?format=json`;

    return this.http.get<any[]>(url).pipe(
      map(resp => {
        const data = resp?.[1]?.[0];
        if (!data) return null;
        return {
          name: data.name,
          capital: data.capitalCity,
          region: data.region?.value,
          incomeLevel: data.incomeLevel?.value,
          iso2Code: data.iso2Code,
          lendingType: data.lendingType?.value
        } as CountryInfo;
      })
    );
  }
}