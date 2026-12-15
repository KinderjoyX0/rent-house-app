/*
   Licensed to the Apache Software Foundation (ASF) under one or more
   contributor license agreements.  See the NOTICE file distributed with
   this work for additional information regarding copyright ownership.
   The ASF licenses this file to You under the Apache License, Version 2.0
   (the "License"); you may not use this file except in compliance with
   the License.  You may obtain a copy of the License at

       http://www.apache.org/licenses/LICENSE-2.0

   Unless required by applicable law or agreed to in writing, software
   distributed under the License is distributed on an "AS IS" BASIS,
   WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   See the License for the specific language governing permissions and
   limitations under the License.
*/
var showControllersOnly = false;
var seriesFilter = "";
var filtersOnlySampleSeries = true;

/*
 * Add header in statistics table to group metrics by category
 * format
 *
 */
function summaryTableHeader(header) {
    var newRow = header.insertRow(-1);
    newRow.className = "tablesorter-no-sort";
    var cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Requests";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 3;
    cell.innerHTML = "Executions";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 7;
    cell.innerHTML = "Response Times (ms)";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 1;
    cell.innerHTML = "Throughput";
    newRow.appendChild(cell);

    cell = document.createElement('th');
    cell.setAttribute("data-sorter", false);
    cell.colSpan = 2;
    cell.innerHTML = "Network (KB/sec)";
    newRow.appendChild(cell);
}

/*
 * Populates the table identified by id parameter with the specified data and
 * format
 *
 */
function createTable(table, info, formatter, defaultSorts, seriesIndex, headerCreator) {
    var tableRef = table[0];

    // Create header and populate it with data.titles array
    var header = tableRef.createTHead();

    // Call callback is available
    if(headerCreator) {
        headerCreator(header);
    }

    var newRow = header.insertRow(-1);
    for (var index = 0; index < info.titles.length; index++) {
        var cell = document.createElement('th');
        cell.innerHTML = info.titles[index];
        newRow.appendChild(cell);
    }

    var tBody;

    // Create overall body if defined
    if(info.overall){
        tBody = document.createElement('tbody');
        tBody.className = "tablesorter-no-sort";
        tableRef.appendChild(tBody);
        var newRow = tBody.insertRow(-1);
        var data = info.overall.data;
        for(var index=0;index < data.length; index++){
            var cell = newRow.insertCell(-1);
            cell.innerHTML = formatter ? formatter(index, data[index]): data[index];
        }
    }

    // Create regular body
    tBody = document.createElement('tbody');
    tableRef.appendChild(tBody);

    var regexp;
    if(seriesFilter) {
        regexp = new RegExp(seriesFilter, 'i');
    }
    // Populate body with data.items array
    for(var index=0; index < info.items.length; index++){
        var item = info.items[index];
        if((!regexp || filtersOnlySampleSeries && !info.supportsControllersDiscrimination || regexp.test(item.data[seriesIndex]))
                &&
                (!showControllersOnly || !info.supportsControllersDiscrimination || item.isController)){
            if(item.data.length > 0) {
                var newRow = tBody.insertRow(-1);
                for(var col=0; col < item.data.length; col++){
                    var cell = newRow.insertCell(-1);
                    cell.innerHTML = formatter ? formatter(col, item.data[col]) : item.data[col];
                }
            }
        }
    }

    // Add support of columns sort
    table.tablesorter({sortList : defaultSorts});
}

$(document).ready(function() {

    // Customize table sorter default options
    $.extend( $.tablesorter.defaults, {
        theme: 'blue',
        cssInfoBlock: "tablesorter-no-sort",
        widthFixed: true,
        widgets: ['zebra']
    });

    var data = {"OkPercent": 2.253401360544218, "KoPercent": 97.74659863945578};
    var dataset = [
        {
            "label" : "FAIL",
            "data" : data.KoPercent,
            "color" : "#FF6347"
        },
        {
            "label" : "PASS",
            "data" : data.OkPercent,
            "color" : "#9ACD32"
        }];
    $.plot($("#flot-requests-summary"), dataset, {
        series : {
            pie : {
                show : true,
                radius : 1,
                label : {
                    show : true,
                    radius : 3 / 4,
                    formatter : function(label, series) {
                        return '<div style="font-size:8pt;text-align:center;padding:2px;color:white;">'
                            + label
                            + '<br/>'
                            + Math.round10(series.percent, -2)
                            + '%</div>';
                    },
                    background : {
                        opacity : 0.5,
                        color : '#000'
                    }
                }
            }
        },
        legend : {
            show : true
        }
    });

    // Creates APDEX table
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.014635709707285807, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.023571428571428573, 500, 1500, "Skenario 4: Transaksi Lintas-Tabel (Booking ACID)"], "isController": true}, {"data": [0.020773638968481375, 500, 1500, "04_POST_Booking_ACID"], "isController": false}, {"data": [0.017451759364358683, 500, 1500, "Skenario 2: Pencarian & Filter Pembayaran (1M Baris)"], "isController": true}, {"data": [0.021970233876683204, 500, 1500, "Skenario 1: Login Multi-Role"], "isController": true}, {"data": [0.0, 500, 1500, "03_GET_Laporan_Ringkasan"], "isController": false}, {"data": [0.017793594306049824, 500, 1500, "01_POST_Login"], "isController": false}, {"data": [0.013956137852463685, 500, 1500, "02_GET_Pembayaran_Paginasi"], "isController": false}, {"data": [0.005714285714285714, 500, 1500, "Skenario 3: Laporan & Agregasi"], "isController": true}]}, function(index, item){
        switch(index){
            case 0:
                item = item.toFixed(3);
                break;
            case 1:
            case 2:
                item = formatDuration(item);
                break;
        }
        return item;
    }, [[0, 0]], 3);

    // Create statistics table
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 7056, 6897, 97.74659863945578, 486.4423185941037, 0, 60703, 28.0, 212.0, 319.14999999999964, 1470.030000000006, 40.05472328975527, 11.413228780533496, 10.682609975221249], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["Skenario 4: Transaksi Lintas-Tabel (Booking ACID)", 700, 683, 97.57142857142857, 62.700000000000045, 0, 736, 27.0, 154.89999999999998, 306.0, 500.85000000000014, 5.908020559911549, 1.346440193424373, 1.9777280153059933], "isController": true}, {"data": ["04_POST_Booking_ACID", 698, 683, 97.85100286532952, 61.95845272206309, 5, 625, 27.0, 154.10000000000002, 306.0, 486.14999999999986, 5.913099463754733, 1.3514589889912998, 1.9850999079784484], "isController": false}, {"data": ["Skenario 2: Pencarian & Filter Pembayaran (1M Baris)", 3524, 3435, 97.4744608399546, 93.07434733257647, 0, 7348, 28.5, 209.0, 317.0, 690.75, 28.801673831668765, 9.3322960426304, 8.191642884069994], "isController": true}, {"data": ["Skenario 1: Login Multi-Role", 1411, 1378, 97.66123316796597, 69.27498228206949, 0, 1427, 28.0, 217.79999999999995, 300.1999999999989, 501.8799999999999, 11.81316611270648, 2.4452121644843148, 3.170478020896997], "isController": true}, {"data": ["03_GET_Laporan_Ringkasan", 1392, 1387, 99.64080459770115, 1519.387931034481, 4, 60018, 26.0, 226.10000000000014, 360.0499999999997, 60004.0, 7.92895835588036, 2.033671283585575, 1.5011980480920943], "isController": false}, {"data": ["01_POST_Login", 1405, 1378, 98.07829181494662, 68.74163701067619, 4, 1427, 29.0, 215.20000000000027, 294.2000000000003, 497.82000000000016, 11.792650786456496, 2.451389741338067, 3.178487907287103], "isController": false}, {"data": ["02_GET_Pembayaran_Paginasi", 3511, 3435, 97.8353745371689, 92.71404158359431, 4, 7348, 29.0, 208.80000000000018, 317.0, 661.5600000000013, 28.8297313275964, 9.375975087039349, 8.229983195144682], "isController": false}, {"data": ["Skenario 3: Laporan & Agregasi", 1400, 1387, 99.07142857142857, 1516.1021428571412, 0, 60703, 26.0, 223.9000000000001, 358.95000000000005, 60008.0, 7.956308500179016, 2.029025163956786, 1.4977684153022544], "isController": true}]}, function(index, item){
        switch(index){
            // Errors pct
            case 3:
                item = item.toFixed(2) + '%';
                break;
            // Mean
            case 4:
            // Mean
            case 7:
            // Median
            case 8:
            // Percentile 1
            case 9:
            // Percentile 2
            case 10:
            // Percentile 3
            case 11:
            // Throughput
            case 12:
            // Kbytes/s
            case 13:
            // Sent Kbytes/s
                item = item.toFixed(2);
                break;
        }
        return item;
    }, [[0, 0]], 0, summaryTableHeader);

    // Create error table
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["Non HTTP response code: java.net.SocketTimeoutException", 9, 0.13049151805132667, 0.12755102040816327], "isController": false}, {"data": ["500", 5, 0.0724952878062926, 0.07086167800453515], "isController": false}, {"data": ["500/Internal Server Error", 6854, 99.37654052486589, 97.13718820861678], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 29, 0.420472669276497, 0.41099773242630383], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 7056, 6897, "500/Internal Server Error", 6854, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 29, "Non HTTP response code: java.net.SocketTimeoutException", 9, "500", 5, "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": ["Skenario 4: Transaksi Lintas-Tabel (Booking ACID)", 3, 1, "500", 1, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["04_POST_Booking_ACID", 698, 683, "500/Internal Server Error", 683, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["Skenario 2: Pencarian & Filter Pembayaran (1M Baris)", 17, 2, "500", 2, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["Skenario 1: Login Multi-Role", 8, 2, "500", 2, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["03_GET_Laporan_Ringkasan", 1392, 1387, "500/Internal Server Error", 1358, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 29, "", "", "", "", "", ""], "isController": false}, {"data": ["01_POST_Login", 1405, 1378, "500/Internal Server Error", 1378, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["02_GET_Pembayaran_Paginasi", 3511, 3435, "500/Internal Server Error", 3435, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["Skenario 3: Laporan & Agregasi", 22, 9, "Non HTTP response code: java.net.SocketTimeoutException", 9, "", "", "", "", "", "", "", ""], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
