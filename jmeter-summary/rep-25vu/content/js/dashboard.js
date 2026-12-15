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

    var data = {"OkPercent": 6.24235006119951, "KoPercent": 93.75764993880048};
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
    createTable($("#apdexTable"), {"supportsControllersDiscrimination": true, "overall": {"data": [0.042575071986836695, 500, 1500, "Total"], "isController": false}, "titles": ["Apdex", "T (Toleration threshold)", "F (Frustration threshold)", "Label"], "items": [{"data": [0.0720164609053498, 500, 1500, "Skenario 4: Transaksi Lintas-Tabel (Booking ACID)"], "isController": true}, {"data": [0.06818181818181818, 500, 1500, "04_POST_Booking_ACID"], "isController": false}, {"data": [0.04265791632485644, 500, 1500, "Skenario 2: Pencarian & Filter Pembayaran (1M Baris)"], "isController": true}, {"data": [0.07566462167689161, 500, 1500, "Skenario 1: Login Multi-Role"], "isController": true}, {"data": [0.0, 500, 1500, "03_GET_Laporan_Ringkasan"], "isController": false}, {"data": [0.06804123711340206, 500, 1500, "01_POST_Login"], "isController": false}, {"data": [0.04029605263157895, 500, 1500, "02_GET_Pembayaran_Paginasi"], "isController": false}, {"data": [0.004123711340206186, 500, 1500, "Skenario 3: Laporan & Agregasi"], "isController": true}]}, function(index, item){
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
    createTable($("#statisticsTable"), {"supportsControllersDiscrimination": true, "overall": {"data": ["Total", 2451, 2298, 93.75764993880048, 1138.5210118319062, 0, 60749, 26.0, 112.0, 339.8000000000002, 60002.0, 14.65190516612666, 6.5734281688256955, 3.8851170852213626], "isController": false}, "titles": ["Label", "#Samples", "FAIL", "Error %", "Average", "Min", "Max", "Median", "90th pct", "95th pct", "99th pct", "Transactions/s", "Received", "Sent"], "items": [{"data": ["Skenario 4: Transaksi Lintas-Tabel (Booking ACID)", 243, 225, 92.5925925925926, 44.76543209876544, 0, 666, 24.0, 97.19999999999999, 160.19999999999976, 381.92000000000013, 2.059898107097748, 0.48269755789754765, 0.6887767739071097], "isController": true}, {"data": ["04_POST_Booking_ACID", 242, 225, 92.97520661157024, 44.9504132231405, 5, 666, 24.0, 97.40000000000003, 160.89999999999992, 382.4899999999996, 2.0678105133638662, 0.486553957998667, 0.6942795960720145], "isController": false}, {"data": ["Skenario 2: Pencarian & Filter Pembayaran (1M Baris)", 1219, 1143, 93.76538146021329, 113.02871205906484, 0, 11930, 27.0, 104.0, 202.0, 2900.6, 9.850903066790577, 5.687761374196937, 2.805479514323811], "isController": true}, {"data": ["Skenario 1: Login Multi-Role", 489, 449, 91.8200408997955, 60.787321063394714, 0, 752, 26.0, 119.0, 332.5, 558.0000000000007, 4.102108097678828, 0.8669842034234567, 1.0966021814994087], "isController": true}, {"data": ["03_GET_Laporan_Ringkasan", 483, 476, 98.55072463768116, 3938.4120082815734, 4, 60041, 24.0, 133.80000000000007, 60001.8, 60007.8, 2.907116718027735, 1.0721532883372256, 0.5330231230137712], "isController": false}, {"data": ["01_POST_Login", 485, 449, 92.57731958762886, 61.28865979381447, 4, 752, 26.0, 119.40000000000003, 334.6999999999999, 559.1999999999996, 4.092827004219409, 0.8721568433544303, 1.1031447784810127], "isController": false}, {"data": ["02_GET_Pembayaran_Paginasi", 1216, 1143, 93.9967105263158, 112.22697368421056, 5, 11930, 27.0, 104.59999999999991, 202.29999999999973, 2900.66, 9.876142131979696, 5.7164022842639595, 2.8196065989847714], "isController": false}, {"data": ["Skenario 3: Laporan & Agregasi", 485, 476, 98.14432989690722, 3933.5917525773193, 0, 60749, 23.0, 133.2000000000001, 60001.7, 60263.26, 2.9061754730774303, 1.0673863352078665, 0.530653222858718], "isController": true}]}, function(index, item){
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
    createTable($("#errorsTable"), {"supportsControllersDiscrimination": false, "titles": ["Type of error", "Number of errors", "% in errors", "% in all samples"], "items": [{"data": ["Non HTTP response code: java.net.SocketTimeoutException", 5, 0.2175805047867711, 0.2039983680130559], "isController": false}, {"data": ["500/Internal Server Error", 2268, 98.69451697127937, 92.53365973072215], "isController": false}, {"data": ["Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 25, 1.0879025239338556, 1.0199918400652794], "isController": false}]}, function(index, item){
        switch(index){
            case 2:
            case 3:
                item = item.toFixed(2) + '%';
                break;
        }
        return item;
    }, [[1, 1]]);

        // Create top5 errors by sampler
    createTable($("#top5ErrorsBySamplerTable"), {"supportsControllersDiscrimination": false, "overall": {"data": ["Total", 2451, 2298, "500/Internal Server Error", 2268, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 25, "Non HTTP response code: java.net.SocketTimeoutException", 5, "", "", "", ""], "isController": false}, "titles": ["Sample", "#Samples", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors", "Error", "#Errors"], "items": [{"data": [], "isController": false}, {"data": ["04_POST_Booking_ACID", 242, 225, "500/Internal Server Error", 225, "", "", "", "", "", "", "", ""], "isController": false}, {"data": [], "isController": false}, {"data": [], "isController": false}, {"data": ["03_GET_Laporan_Ringkasan", 483, 476, "500/Internal Server Error", 451, "Non HTTP response code: java.net.SocketTimeoutException/Non HTTP response message: Read timed out", 25, "", "", "", "", "", ""], "isController": false}, {"data": ["01_POST_Login", 485, 449, "500/Internal Server Error", 449, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["02_GET_Pembayaran_Paginasi", 1216, 1143, "500/Internal Server Error", 1143, "", "", "", "", "", "", "", ""], "isController": false}, {"data": ["Skenario 3: Laporan & Agregasi", 14, 5, "Non HTTP response code: java.net.SocketTimeoutException", 5, "", "", "", "", "", "", "", ""], "isController": false}]}, function(index, item){
        return item;
    }, [[0, 0]], 0);

});
